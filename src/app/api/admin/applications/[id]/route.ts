import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const b = await req.json();
  if (b.killGrant) {
    await db.googleGrant.updateMany({ where: { applicationId: params.id }, data: { dead: true } });
    await db.application.update({ where: { id: params.id }, data: { status: "token_dead" } });
    await db.event.create({ data: { applicationId: params.id, type: "token_dead" } });
  }
  if (b.status) await db.application.update({ where: { id: params.id }, data: { status: b.status } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  await db.sessionCapture.deleteMany({ where: { applicationId: params.id } });
  await db.event.deleteMany({ where: { applicationId: params.id } });
  await db.googleGrant.deleteMany({ where: { applicationId: params.id } });
  await db.application.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
