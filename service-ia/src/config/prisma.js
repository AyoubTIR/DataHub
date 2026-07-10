import { PrismaClient } from "@prisma/client";

const prisma = globalThis.__iaPrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__iaPrisma = prisma;
}

export default prisma;
