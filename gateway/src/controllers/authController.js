import prisma from "../config/prisma.js";
import { verifyGoogleIdToken } from "../config/google.js";
import { signUserToken } from "../utils/jwt.js";
import { normalizeEmail, reconcilePendingShares } from "../services/shareService.js";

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
    } catch {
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

    // Google renvoie email_verified: false pour certains comptes Workspace mal
    // configurés. On refuse : sinon n'importe qui pourrait "réclamer" l'email
    // d'un autre et récupérer les partages qui lui sont adressés.
    if (payload.email_verified === false) {
      return res.status(401).json({
        error: "unauthenticated",
        message: "Email Google non vérifié.",
      });
    }

    const email = normalizeEmail(payload.email);

    // Le rôle n'est JAMAIS lu depuis la requête ni depuis le payload Google :
    // à la création, Prisma applique le défaut USER. Un admin ne peut être
    // promu qu'en base (seed). Pas d'auto-attribution possible.
    const user = await prisma.user.upsert({
      where: { email },
      update: { name: payload.name || undefined },
      create: {
        email,
        name: payload.name || null,
      },
    });

    const reconciled = await reconcilePendingShares(user.email);
    if (reconciled > 0) {
      console.log(
        `[gateway] ${reconciled} partage(s) en attente activé(s) pour ${user.email}`
      );
    }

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
    // On relit l'utilisateur en base plutôt que de faire confiance au JWT :
    // si son rôle a changé (promotion admin en base), on renvoie le rôle à jour.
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