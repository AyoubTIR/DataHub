import { computeStats } from "../services/statsService.js";
import { EmptyFileError, UnsupportedFileError } from "../services/fileParser.js";

export function analyzeFile(req, res) {
  if (!req.file) {
    return res.status(400).json({
      error: "bad_request",
      message: "Aucun fichier reçu (champ multipart attendu : 'file').",
    });
  }

  const { reportId } = req.body;

  try {
    const stats = computeStats({
      reportId,
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      buffer: req.file.buffer,
    });

    return res.json(stats);
  } catch (err) {
    if (err instanceof EmptyFileError) {
      return res.status(422).json({ error: "empty_file", message: err.message });
    }
    if (err instanceof UnsupportedFileError) {
      return res.status(422).json({ error: "unsupported_file", message: err.message });
    }

    console.error("[service-analyse] Erreur inattendue pendant l'analyse :", err);
    return res.status(500).json({
      error: "analysis_failed",
      message: "Une erreur est survenue pendant l'analyse du fichier.",
    });
  }
}