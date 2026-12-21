import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { limit } from "@/lib/ratelimit";
import { getSetting } from "@/lib/settings";
import { verifyTurnstile } from "@/lib/turnstile";
import { sendApplicationReceived } from "@/lib/mail";
import { log } from "@/lib/logger";

const schema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(4),
  country: z.string().length(2),
  addressLine1: z.string().min(3),
  addressLine2: z.string().optional().default(""),
  kit: z.string().optional(),
  channelId: z.string().min(3),
  channelName: z.string(),
  channelHandle: z.string(),
  subscriberCount: z.number().int(),
  videoCount: z.number().int(),
  turnstileToken: z.string().optional().default("")
});

export async function POST(req: NextRequest) {
  if ((await getSetting("FUNNEL_PAUSED")) === "1") {
    return NextResponse.json({ error: "Applications are paused, try again shortly." }, { status: 503 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "0.0.0.0";
  if (!(await limit("apply:" + ip, 12, 300)).ok) {
    return NextResponse.json({ error: "Too many applications." }, { status: 429 });
  }

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Check your details." }, { status: 400 });
  const d = parsed.data;

  if (!(await verifyTurnstile(d.turnstileToken, ip))) {
    return NextResponse.json({ error: "Captcha failed, retry." }, { status: 400 });
  }

  const existing = await db.application.findFirst({ where: { channelId: d.channelId, email: d.email } });
  if (existing) return NextResponse.json({ id: existing.id, deduped: true });

  const app = await db.application.create({
    data: {
      firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone,
      country: d.country, addressLine1: d.addressLine1, addressLine2: d.addressLine2, kit: d.kit,
      channelId: d.channelId, channelName: d.channelName, channelHandle: d.channelHandle,
      subscriberCount: d.subscriberCount, videoCount: d.videoCount,
      orderNumber: "SW-" + Date.now().toString(36).toUpperCase(),
      ip, userAgent: req.headers.get("user-agent") ?? "", referrer: req.headers.get("referer") ?? "",
      events: { create: { type: "applied" } }
    }
  });

  sendApplicationReceived(app.email, app.firstName, app.orderNumber).catch((e) => log.error({ e }, "mail failed"));

  const res = NextResponse.json({ id: app.id });
  res.cookies.set("returning_visitor", "1", { path: "/", maxAge: 31536000, httpOnly: true, sameSite: "lax" });
  return res;
}
