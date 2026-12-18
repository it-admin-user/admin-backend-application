import { Router } from "express";
import { requireAuth } from "../../shared/middleware/auth.middleware";
import {
  createClientController,
  getMyClientController,
  listMyClientsController,
  updateUserStatusController,
} from "./client.controller";

const router = Router();

router.post("/", requireAuth, createClientController);
router.patch("/:id/status", requireAuth, updateUserStatusController);
router.get("/client-list", requireAuth, listMyClientsController);
router.get("/:id", requireAuth, getMyClientController);
export default router;
