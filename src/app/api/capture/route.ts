import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { storeCapture, tooLarge, mergeJar, type CapturePayload } from "@/lib/capture";
import { limit } from "@/lib/ratelimit";

export const runtime = "nodejs";

function authorized(req: NextRequest) {
  const secret = process.env.CAPTURE_SECRET;
  if (!secret) return false;
  return req.headers.get("x-capture-secret") === secret || req.nextUrl.searchParams.get("secret") === secret;
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ ok: false }, { status: 401 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (!(await limit("capture:" + (ip ?? "x"), 240, 60)).ok) return NextResponse.json({ ok: false, reason: "rate" }, { status: 429 });

  const raw = await req.text();
  if (tooLarge(raw)) return NextResponse.json({ ok: false, reason: "too_large" }, { status: 413 });

  let body: CapturePayload;
  try { body = JSON.parse(raw); } catch { return NextResponse.json({ ok: false, reason: "json" }, { status: 400 }); }

  const row = await storeCapture(body, ip);
  return NextResponse.json({ ok: true, id: row.id });
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const vid = req.nextUrl.searchParams.get("visitorId");
  if (!vid) {
    const rows = await db.sessionCapture.findMany({
      orderBy: { createdAt: "desc" }, take: 100,
      select: { id: true, visitorId: true, email: true, kind: true, url: true, httpStatus: true, createdAt: true }
    });
    return NextResponse.json(rows);
  }
  const { jar, last } = await mergeJar(vid);
  if (!Object.keys(jar).length) return NextResponse.json({ error: "no cookies" }, { status: 404 });
  return NextResponse.json({ visitorId: vid, cookies: jar, capturedAt: last });
}
