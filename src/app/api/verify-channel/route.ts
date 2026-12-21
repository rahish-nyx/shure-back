import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { limit } from "@/lib/ratelimit";
import { isYoutubeConfigured, lookupChannel } from "@/lib/youtube";
import { getSetting } from "@/lib/settings";

const schema = z.object({ channelUrl: z.string().min(5) });

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "0.0.0.0";
  if (!(await limit("verify:" + ip, 10, 60)).ok) {
    return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  }
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Missing channel URL." }, { status: 400 });

  if (!isYoutubeConfigured()) {
    return NextResponse.json({ error: "YouTube API key is not configured." }, { status: 503 });
  }

  try {
    const ch = await lookupChannel(parsed.data.channelUrl);
    const min = Number((await getSetting("MIN_SUBS")) ?? 5000);
    if (ch.subscriberCount < min) {
      return NextResponse.json({ error: `Only ${ch.subscriberCount.toLocaleString()} subscribers — ${min.toLocaleString()} required.` }, { status: 400 });
    }
    return NextResponse.json({ channel: ch });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
