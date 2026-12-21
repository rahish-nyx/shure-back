import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { kv } from "@/lib/redis";
import { signState } from "@/lib/state";
import { authUrl, baseUrl } from "@/lib/google";
import { getSetting } from "@/lib/settings";
import { limit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "0.0.0.0";
  if (!(await limit("oauth:" + ip, 20, 300)).ok) return NextResponse.redirect(baseUrl() + "/verify?error=rate");

  let appId = req.nextUrl.searchParams.get("app");
  if (!appId || appId === "new") {
    const app = await db.application.create({
      data: {
        firstName: "New", lastName: "Creator", email: "pending@example.com", phone: "pending",
        country: "US", addressLine1: "pending",
        channelId: "UC_NEW_" + crypto.randomUUID().slice(0, 8),
        channelName: "Pending verification", channelHandle: "pending",
        subscriberCount: 0, videoCount: 0, orderNumber: "SW-" + Date.now().toString(36).toUpperCase()
      }
    });
    appId = app.id;
  }

  const app = await db.application.findUnique({ where: { id: appId } });
  if (!app) return NextResponse.redirect(baseUrl() + "/verify");

  const nonce = crypto.randomUUID();
  await kv.set("oauth:state:" + nonce, appId, 600);

  const clientId = (await getSetting("GOOGLE_CLIENT_ID")) ?? process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.redirect(baseUrl() + "/verify?error=config");

  const state = await signState(appId, nonce);
  await db.event.create({ data: { applicationId: appId, type: "oauth_start" } });
  return NextResponse.redirect(authUrl(clientId, state));
}
