import prisma from "../config/prisma.js";

// Appelé uniquement par service-ia, en interne (réseau Docker) — pas de JWT ici,
// ce n'est pas une route destinée au frontend/aux utilisateurs finaux.
export async function getInternalReportStats(req, res, next) {
  try {
    const report = await prisma.report.findUnique({
      where: { id: req.params.id },
    });

    if (!report) {
      return res.status(404).json({ error: "not_found", message: "Rapport introuvable." });
    }

    return res.json({
      id: report.id,
      filename: report.filename,
      stats: report.stats,
    });
  } catch (err) {
    return next(err);
  }
}
