import prisma from "../config/prisma.js";
import { verifyGoogleIdToken } from "../config/google.js";
import { signUserToken } from "../utils/jwt.js";

export async function googleLogin(req, res, next) {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({
        error: "bad_request",
        message: "idToken manquant dans le corps de la requête.",
      });
    }

    let payload;
    try {
      payload = await verifyGoogleIdToken(idToken);
    } catch (err) {
      return res.status(401).json({
        error: "unauthenticated",
        message: "id_token Google invalide.",
      });
    }

    if (!payload?.email) {
      return res.status(401).json({
        error: "unauthenticated",
        message: "Le token Google ne contient pas d'email.",
      });
    }

    const user = await prisma.user.upsert({
      where: { email: payload.email },
      update: { name: payload.name || undefined },
      create: {
        email: payload.email,
        name: payload.name || null,
      },
    });

    await prisma.reportShare.updateMany({
      where: { email: user.email, status: "PENDING" },
      data: { status: "ACTIVE" },
    });

    const token = signUserToken(user);

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });

    if (!user) {
      return res.status(404).json({
        error: "not_found",
        message: "Utilisateur introuvable.",
      });
    }

    return res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
  } catch (err) {
    return next(err);
  }
}
