import { Router } from "express";
import authRoutes from "./authRoutes.js";
import reportRoutes from "./reportRoutes.js";
import publicRoutes from "./publicRoutes.js";
import internalRoutes from "./internalRoutes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/reports", reportRoutes);
router.use("/public", publicRoutes);
router.use("/internal", internalRoutes);

export default router;
