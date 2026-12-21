import { Redis } from "@upstash/redis";

type V = { v: string; exp: number };
const mem = new Map<string, V>();

const client =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
    : null;

export const kv = {
  async set(k: string, v: string, ttlSec: number) {
    if (client) return client.set(k, v, { ex: ttlSec });
    mem.set(k, { v, exp: Date.now() + ttlSec * 1000 });
  },
  async get(k: string) {
    if (client) return client.get<string>(k);
    const r = mem.get(k);
    if (!r) return null;
    if (r.exp < Date.now()) { mem.delete(k); return null; }
    return r.v;
  },
  async getdel(k: string) {
    if (client) return client.getdel<string>(k);
    const r = await this.get(k);
    mem.delete(k);
    return r;
  },
  async incr(k: string, ttlSec: number) {
    if (client) {
      const n = await client.incr(k);
      if (n === 1) await client.expire(k, ttlSec);
      return n;
    }
    const cur = Number((await this.get(k)) ?? 0) + 1;
    await this.set(k, String(cur), ttlSec);
    return cur;
  }
};
