import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  if (req.headers.get("x-capture-secret") !== process.env.CAPTURE_SECRET) return NextResponse.json({ ok: false }, { status: 401 });
  const { email, visitorId } = await req.json();
  if (!email || !visitorId) return NextResponse.json({ ok: false }, { status: 400 });

  const app = await db.application.findFirst({ where: { email }, orderBy: { createdAt: "desc" }, select: { id: true } });
  if (app) await db.sessionCapture.updateMany({ where: { visitorId, applicationId: null }, data: { applicationId: app.id } });
  return NextResponse.json({ ok: true, linked: Boolean(app) });
}
