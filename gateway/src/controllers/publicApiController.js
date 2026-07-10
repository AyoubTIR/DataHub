import { fetchReportWithStats } from "../services/iaClient.js";

export async function getReportStats(req, res, next) {
  try {
    const result = await fetchReportWithStats(req.report.id);

    if (!result.ok) {
      return res.status(200).json({
        id: req.report.id,
        filename: req.report.filename,
        status: req.report.status,
        stats: null,
        explanation: null,
        charts: null,
        message:
          "Les stats ne sont pas encore disponibles (microservice IA en cours d'implémentation).",
      });
    }

    return res.json(result.data);
  } catch (err) {
    return next(err);
  }
}
