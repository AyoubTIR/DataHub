
export function notFoundHandler(req, res) {
  res.status(404).json({
    error: "not_found",
    message: `Route ${req.method} ${req.originalUrl} introuvable.`,
  });
}

export function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error("[gateway] Erreur non gérée :", err);

  if (err?.name === "MulterError") {
    return res.status(400).json({
      error: "upload_error",
      message: err.message,
    });
  }

  if (err?.code === "P2025") {
    return res.status(404).json({
      error: "not_found",
      message: "Ressource introuvable.",
    });
  }

  const status = err?.status || 500;
  return res.status(status).json({
    error: status === 500 ? "internal_error" : err.error || "error",
    message:
      status === 500
        ? "Une erreur interne est survenue."
        : err.message || "Erreur.",
  });
}
