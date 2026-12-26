import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

export const db = g.prisma ?? new PrismaClient({ log: ["warn", "error"], allowDiskUse: true });
if (process.env.NODE_ENV !== "production") g.prisma = db;
