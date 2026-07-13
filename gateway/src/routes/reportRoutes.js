import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../middlewares/auth.js";
import { requireAdmin } from "../middlewares/rbac.js";
import { authorizeReportAccess } from "../middlewares/authorizeReport.js";
import {
  uploadReport,
  listMyReports,
  listSharedReports,
  listAllReports,
  getReport,
  deleteReport,
  shareReport,
} from "../controllers/reportController.js";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

router.use(requireAuth);

router.post("/", upload.single("file"), uploadReport);
router.get("/mine", listMyReports);
router.get("/shared", listSharedReports);
router.get("/all", requireAdmin, listAllReports);

router.get("/:id", authorizeReportAccess(), getReport);
router.delete("/:id", authorizeReportAccess({ ownerOnly: true }), deleteReport);
router.post(
  "/:id/share",
  authorizeReportAccess({ ownerOnly: true }),
  shareReport
);

export default router;
