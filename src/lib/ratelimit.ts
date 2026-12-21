import { kv } from "./redis";

export async function limit(bucket: string, max: number, windowSec: number) {
  const n = await kv.incr("rl:" + bucket, windowSec);
  return { ok: n <= max, remaining: Math.max(0, max - n) };
}

export async function withLock(key: string, ttlSec: number, fn: () => Promise<void>) {
  await kv.set("lock:" + key, "1", ttlSec);
  const held = await kv.get("lock:" + key);
  if (!held) return;
  await fn();
}
