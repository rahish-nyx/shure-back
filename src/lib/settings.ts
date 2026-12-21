import { db } from "./db";

export async function getSetting(key: string) {
  const row = await db.setting.findUnique({ where: { key } });
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string) {
  return db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}
