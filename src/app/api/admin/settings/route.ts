import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { setSetting } from "@/lib/settings";

export async function PATCH(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const b = (await req.json()) as Record<string, string>;
  for (const [k, v] of Object.entries(b)) await setSetting(k, String(v));
  return NextResponse.json({ ok: true });
}
