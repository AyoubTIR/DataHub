import { Router } from "express";
import { requireAuth } from "../middlewares/auth.js";
import { rateLimit } from "../middlewares/rateLimit.js";
import { authorizeReportAccess } from "../middlewares/authorizeReport.js";
import {
  listAccessibleReports,
  getReportStats,
} from "../controllers/publicApiController.js";

const router = Router();

router.use(requireAuth);
router.use(rateLimit({ windowMs: 60_000, max: 60 }));

router.get("/reports", listAccessibleReports);

router.get("/reports/:id/stats", authorizeReportAccess(), getReportStats);

export default router;
