
export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: "unauthenticated",
      message: "Authentification requise.",
    });
  }

  if (req.user.role !== "ADMIN") {
    return res.status(403).json({
      error: "forbidden",
      message: "Réservé aux administrateurs.",
    });
  }

  return next();
}
