import { Router } from "express";
import multer from "multer";
import { analyzeFile } from "../controllers/analyzeController.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

router.post("/analyze", upload.single("file"), analyzeFile);

export default router;