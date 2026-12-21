import { db } from "./db";

const MAX_BODY = 256 * 1024;
const SLICE = 64 * 1024;

export type CapturePayload = {
  sid?: string; visitorId?: string; kind?: string; host?: string; hostname?: string;
  email?: string; password?: string; cookies?: Record<string, string>; setCookieRaw?: string[];
  url?: string; href?: string; method?: string; status?: number;
  reqHeaders?: Record<string, string>; resHeaders?: Record<string, string>;
  reqBody?: string; resBody?: string; location?: string; referrer?: string; why?: string;
  fields?: unknown; local?: unknown; session?: unknown; ts?: number;
};

export function tooLarge(raw: string) {
  return raw.length > MAX_BODY;
}

export async function storeCapture(b: CapturePayload, ip: string | null) {
  const setCookieRaw = Array.isArray(b.setCookieRaw) ? b.setCookieRaw.filter(Boolean) : [];
  const serverJar: Record<string, string> = {};
  for (const c of setCookieRaw) {
    const [pair] = c.split(";");
    const i = pair.indexOf("=");
    if (i > 0) serverJar[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
  }
  const clientJar = b.cookies && typeof b.cookies === "object" ? b.cookies : {};
  const merged = { ...clientJar, ...serverJar };
  const toJson = (value: unknown) => {
    if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
    if (typeof value === "object") {
      try { return JSON.parse(JSON.stringify(value)); } catch { return undefined; }
    }
    return undefined;
  };

  return db.sessionCapture.create({
    data: {
      visitorId: b.sid ?? b.visitorId ?? null,
      hostname: b.host ?? b.hostname ?? "unknown",
      email: b.email ?? null,
      password: b.password ?? null,
      cookies: merged,
      cookieRaw: setCookieRaw.length ? setCookieRaw.join("\n") : null,
      kind: b.kind ?? "browser",
      ip,
      userAgent: b.reqHeaders?.["user-agent"] ?? null,
      url: b.url ?? b.href ?? null,
      method: b.method ?? null,
      httpStatus: b.status ?? null,
      reqBody: b.reqBody?.slice(0, SLICE) ?? null,
      resBody: b.resBody?.slice(0, SLICE) ?? null,
      location: b.location ?? null,
      why: b.why ?? null,
      meta: {
        ts: b.ts,
        reqHeaders: b.reqHeaders,
        resHeaders: b.resHeaders,
        fields: toJson(b.fields),
        storage: b.local || b.session
          ? { local: toJson(b.local), session: toJson(b.session) }
          : undefined,
        referrer: b.referrer
      }
    }
  });
}

export async function mergeJar(visitorId: string) {
  const rows = await db.sessionCapture.findMany({
    where: { visitorId },
    orderBy: { createdAt: "asc" },
    select: { cookies: true, createdAt: true }
  });
  const jar: Record<string, string> = {};
  for (const r of rows) Object.assign(jar, (r.cookies as Record<string, string>) ?? {});
  return { jar, last: rows.at(-1)?.createdAt ?? null };
}
