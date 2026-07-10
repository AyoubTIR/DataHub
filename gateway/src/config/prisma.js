import { PrismaClient } from "@prisma/client";

const prisma = globalThis.__gatewayPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__gatewayPrisma = prisma;
}

export default prisma;