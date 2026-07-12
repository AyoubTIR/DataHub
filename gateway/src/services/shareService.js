import prisma from "../config/prisma.js";

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(email);
}


export async function reconcilePendingShares(email) {
  const { count } = await prisma.reportShare.updateMany({
    where: { email: normalizeEmail(email), status: "PENDING" },
    data: { status: "ACTIVE" },
  });

  return count;
}
