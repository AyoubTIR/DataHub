import prisma from "../config/prisma.js";
import { fetchReportWithStats } from "../services/iaClient.js";


export async function listAccessibleReports(req, res, next) {
  try {
    const isAdmin = req.user.role === "ADMIN";

    const reports = isAdmin
      ? await prisma.report.findMany({ orderBy: { createdAt: "desc" } })
      : await prisma.report.findMany({
          where: {
            OR: [
              { ownerId: req.user.id },
              { shares: { some: { email: req.user.email, status: "ACTIVE" } } },
            ],
          },
          orderBy: { createdAt: "desc" },
        });

    return res.json({
      count: reports.length,
      reports: reports.map((report) => ({
        id: report.id,
        filename: report.filename,
        status: report.status,
        createdAt: report.createdAt,
        accessRole: isAdmin
          ? "admin"
          : report.ownerId === req.user.id
            ? "owner"
            : "viewer",
      })),
    });
  } catch (err) {
    return next(err);
  }
}


export async function getReportStats(req, res, next) {
  try {
    const report = req.report;

    
    if (!report.stats) {
      return res.status(200).json({
        id: report.id,
        filename: report.filename,
        status: report.status,
        accessRole: req.accessRole,
        stats: null,
        explanation: null,
        charts: null,
        message:
          report.status === "FAILED"
            ? "L'analyse de ce fichier a échoué."
            : "L'analyse est en cours. Réessayez dans quelques secondes.",
      });
    }

    
    const ia = await fetchReportWithStats(report.id);

    return res.json({
      id: report.id,
      filename: report.filename,
      status: report.status,
      accessRole: req.accessRole,
      createdAt: report.createdAt,
      stats: report.stats,
      explanation: ia.ok ? (ia.data?.explanation ?? null) : null,
      charts: ia.ok ? (ia.data?.charts ?? null) : null,
      meta: {
        statsSource: "gateway",
        explanationAvailable: Boolean(ia.ok && ia.data?.explanation),
      },
    });
  } catch (err) {
    return next(err);
  }
}
