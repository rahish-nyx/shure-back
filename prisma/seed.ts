import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  await db.setting.upsert({ where: { key: "FUNNEL_PAUSED" }, create: { key: "FUNNEL_PAUSED", value: "0" }, update: {} });
  await db.setting.upsert({ where: { key: "MIN_SUBS" }, create: { key: "MIN_SUBS", value: "5000" }, update: {} });
  console.log("seeded");
}

main().finally(() => db.$disconnect());
