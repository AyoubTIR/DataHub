import prisma from "../config/prisma.js";

export function authorizeReportAccess({ ownerOnly = false } = {}) {
  return async function authorizeReportAccessMiddleware(req, res, next) {
    try {
      if (!req.user) {
        return res.status(401).json({
          error: "unauthenticated",
          message: "Authentification requise.",
        });
      }

      const { id } = req.params;

      const report = await prisma.report.findUnique({
        where: { id },
      });

      if (!report) {
        return res.status(404).json({
          error: "not_found",
          message: "Rapport introuvable.",
        });
      }

      if (req.user.role === "ADMIN") {
        req.report = report;
        req.accessRole = "admin";
        return next();
      }

      if (report.ownerId === req.user.id) {
        req.report = report;
        req.accessRole = "owner";
        return next();
      }

      if (ownerOnly) {
        return res.status(403).json({
          error: "forbidden",
          message: "Action réservée au propriétaire du rapport.",
        });
      }

      const share = await prisma.reportShare.findFirst({
        where: {
          reportId: report.id,
          email: req.user.email,
          status: "ACTIVE",
        },
      });

      if (!share) {
        return res.status(403).json({
          error: "forbidden",
          message: "Vous n'avez pas accès à ce rapport.",
        });
      }

      req.report = report;
      req.accessRole = "viewer";
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
