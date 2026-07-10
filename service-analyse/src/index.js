import express from "express";
import cors from "cors";
import "dotenv/config";

const app = express();
const PORT = process.env.PORT || 4001;

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "service-analyse" });
});

app.listen(PORT, () => {
  console.log(`service-analyse listening on port ${PORT}`);
});
