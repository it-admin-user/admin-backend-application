import { Router } from "express";
import { requireAuth } from "../../shared/middleware/auth.middleware";
import { validateQuery } from "../../shared/middleware/validate.middleware";
import { getMyPnlSummaryController } from "./pnl.controller";
import { mySummaryQuerySchema } from "./pnl.validator";

const router = Router();

// GET MY P&L SUMMARY API
router.get(
  "/my-summary",
  requireAuth,
  validateQuery(mySummaryQuerySchema),
  getMyPnlSummaryController
);

export default router;
