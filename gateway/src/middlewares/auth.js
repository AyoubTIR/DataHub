import { verifyUserToken } from "../utils/jwt.js";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      error: "unauthenticated",
      message: "Token JWT manquant. Envoyez Authorization: Bearer <token>.",
    });
  }

  try {
    const payload = verifyUserToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    };
    return next();
  } catch (err) {
    return res.status(401).json({
      error: "unauthenticated",
      message: "Token JWT invalide ou expiré.",
    });
  }
}
