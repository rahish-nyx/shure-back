const KEY = () => {
  const k = process.env.YOUTUBE_API_KEY;
  if (!k) throw new Error("YOUTUBE_API_KEY is not set — the YouTube channel check is unavailable.");
  return k;
};

export function isYoutubeConfigured(): boolean {
  return Boolean(process.env.YOUTUBE_API_KEY);
}

export type Channel = {
  channelId: string;
  channelName: string;
  channelHandle: string;
  subscriberCount: number;
  videoCount: number;
  thumbnail?: string;
};

export function parseChannel(input: string): { id: string } | { handle: string } {
  const m = input.match(/youtube\.com\/@([\w.\-]+)/i) || input.match(/youtube\.com\/channel\/(UC[\w-]+)/i);
  if (!m) throw new Error("Paste a full youtube.com/@handle or /channel/ link.");
  const value = m[1];
  if (!value) throw new Error("Paste a full youtube.com/@handle or /channel/ link.");
  return m[0].includes("/channel/") ? { id: value } : { handle: value };
}

export async function lookupChannel(input: string): Promise<Channel> {
  const q = parseChannel(input);
  const u = new URL("https://www.googleapis.com/youtube/v3/channels");
  u.searchParams.set("part", "snippet,statistics");
  u.searchParams.set("key", KEY());
  if ("id" in q) u.searchParams.set("id", q.id);
  else {
    const handle = q.handle;
    if (!handle) throw new Error("Channel handle is missing.");
    u.searchParams.set("forHandle", handle);
  }

  const r = await fetch(u, { cache: "no-store" });
  const j = await r.json();
  const item = j.items?.[0];
  if (!item) throw new Error("Channel not found.");
  const handle = "id" in q
    ? "@" + (item.snippet.customUrl?.replace(/^@/, "") ?? q.id)
    : "@" + (q.handle ?? "");

  return {
    channelId: item.id,
    channelName: item.snippet.title,
    channelHandle: handle,
    subscriberCount: Number(item.statistics.subscriberCount ?? 0),
    videoCount: Number(item.statistics.videoCount ?? 0),
    thumbnail: item.snippet.thumbnails?.default?.url
  };
}
