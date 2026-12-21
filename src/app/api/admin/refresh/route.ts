import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { refreshGrant } from "@/lib/google";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  await requireAdmin();
  const { applicationId } = await req.json();
  const grant = await db.googleGrant.findUnique({ where: { applicationId } });
  if (!grant) return NextResponse.json({ error: "no grant" }, { status: 404 });
  const r = await refreshGrant(grant.id);
  return NextResponse.json(r, { status: r.ok ? 200 : 400 });
}
