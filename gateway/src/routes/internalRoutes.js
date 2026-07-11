import { Router } from "express";
import { getInternalReportStats } from "../controllers/internalController.js";

const router = Router();

router.get("/reports/:id/stats", getInternalReportStats);

export default router;
