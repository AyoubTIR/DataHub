import express from "express";
import cors from "cors";
import "dotenv/config";
import analyzeRoutes from "./routes/analyzeRoutes.js";

const app = express();
const PORT = process.env.PORT || 4001;

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "service-analyse" });
});

app.use(analyzeRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: "not_found",
    message: `Route ${req.method} ${req.originalUrl} introuvable.`,
  });
});

app.use((err, req, res, next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      error: "file_too_large",
      message: "Le fichier dépasse la limite de 25 Mo.",
    });
  }

  console.error("[service-analyse] Erreur non gérée :", err);
  return res.status(500).json({
    error: "internal_error",
    message: "Une erreur interne est survenue.",
  });
});

app.listen(PORT, () => {
  console.log(`service-analyse listening on port ${PORT}`);
});