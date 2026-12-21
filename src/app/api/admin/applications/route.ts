import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  await requireAdmin();
  const q = req.nextUrl.searchParams.get("q") ?? "";
  const rows = await db.application.findMany({
    where: q ? { OR: [{ email: { contains: q } }, { channelName: { contains: q } }] } : {},
    orderBy: { createdAt: "desc" }, take: 200, include: { grant: true }
  });
  return NextResponse.json(rows);
}
