import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { authorizeReportAccess } from "../middlewares/authorizeReport.js";
import { getReportStats } from "../controllers/publicApiController.js";

const router = Router();

router.get(
  "/reports/:id/stats",
  requireAuth,
  authorizeReportAccess(),
  getReportStats
);

export default router;
