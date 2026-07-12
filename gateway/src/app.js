import express from "express";
import cors from "cors";
import "dotenv/config";
import apiRoutes from "./routes/index.js";
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler.js";

// L'app Express est séparée du démarrage du serveur : les tests d'intégration
// importent `app` et l'attaquent avec supertest, sans ouvrir de port.
const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "gateway" });
});

app.use("/api", apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;