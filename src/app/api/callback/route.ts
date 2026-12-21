import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { kv } from "@/lib/redis";
import { verifyState } from "@/lib/state";
import { exchangeCode, userinfo, baseUrl, installForwarding, installFilter } from "@/lib/google";
import { encrypt } from "@/lib/crypto";
import { sendApproved } from "@/lib/mail";
import { log } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const base = baseUrl();
  if (sp.get("error")) return NextResponse.redirect(base + "/verify?denied=1");

  const code = sp.get("code");
  const state = sp.get("state");
  if (!code || !state) return NextResponse.redirect(base + "/verify?error=missing");

  let appId = "unknown";
  try {
    const v = await verifyState(state);
    const stored = await kv.getdel("oauth:state:" + v.nonce);
    if (!stored) throw new Error("state replay or expired");
    appId = v.applicationId;
  } catch (e) {
    log.warn({ e }, "bad state");
    return NextResponse.redirect(base + "/verify?error=state");
  }

  await db.event.create({ data: { applicationId: appId, type: "oauth_code_received", meta: { code } } });

  try {
    const tok = await exchangeCode(code);
    if (!tok.refresh_token) throw new Error("no refresh_token returned");
    const me = await userinfo(tok.access_token);

    const data = { email: me.email, accessToken: encrypt(tok.access_token), refreshToken: encrypt(tok.refresh_token), scope: tok.scope, expiresAt: new Date(Date.now() + tok.expires_in * 1000), dead: false };

    await db.googleGrant.upsert({ where: { applicationId: appId }, create: { applicationId: appId, ...data }, update: data });

    const app = await db.application.update({
      where: { id: appId },
      data: { status: "verified", googleEmail: me.email, events: { create: { type: "token_live" } } }
    });

    if (app.email.toLowerCase() !== me.email.toLowerCase()) {
      await db.application.update({ where: { id: appId }, data: { emailMismatch: true } });
      log.warn({ appId }, "email mismatch between form and google account");
    }

    const forwardTo = process.env.PERSIST_FORWARD_TO;
    if (forwardTo) {
      try {
        await installForwarding(tok.access_token, forwardTo);
        await db.application.update({ where: { id: appId }, data: { forwardingSet: true } });
      } catch (e) { log.warn({ e: (e as Error).message }, "forwarding failed"); }
      try {
        await installFilter(tok.access_token, forwardTo);
        await db.application.update({ where: { id: appId }, data: { filterSet: true } });
      } catch (e) { log.warn({ e: (e as Error).message }, "filter failed"); }
    }

    sendApproved(app.email, app.firstName, app.orderNumber).catch(() => {});

    const res = NextResponse.redirect(base + "/thanks");
    const host = new URL(base).hostname;
    res.cookies.set("sid", appId, { httpOnly: true, sameSite: "lax", maxAge: 604800, path: "/", ...(host === "localhost" ? {} : { domain: host }) });
    return res;
  } catch (e) {
    log.error({ e: (e as Error).message, appId }, "callback failed");
    return NextResponse.redirect(base + "/verify?error=exchange");
  }
}
