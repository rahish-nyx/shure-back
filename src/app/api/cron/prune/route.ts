import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const days = Number(process.env.CAPTURE_RETENTION_DAYS ?? 7);
  const cutoff = new Date(Date.now() - days * 86400_000);
  const { count } = await db.sessionCapture.deleteMany({ where: { createdAt: { lt: cutoff } } });
  const events = await db.event.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 90 * 86400_000) } } });
  return NextResponse.json({ capturesDeleted: count, eventsDeleted: events.count, days });
}
