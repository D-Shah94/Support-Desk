import { Router } from "express";
import healthRoutes from "./health.routes.js";
import ticketsRoutes from "./tickets.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/tickets", ticketsRoutes);

export default router;
