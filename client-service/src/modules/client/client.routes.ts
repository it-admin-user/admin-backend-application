import { Router } from "express";
import { requireAuth } from "../../shared/middleware/auth.middleware";
import { validate } from "../../shared/middleware/validate.middleware";
import { verifyGateway } from "../../shared/middleware/verify-gateway.middleware";
import {
  createClientController,
  getMyClientController,
  listMyClientsController,
  updateUserStatusController,
} from "./client.controller";
import { createClientSchema, updateUserStatusSchema } from "./client.validator";

const router = Router();

router.post("/", requireAuth, validate(createClientSchema), createClientController);
router.patch(
  "/:id/status",
  requireAuth,
  validate(updateUserStatusSchema),
  updateUserStatusController
);
// router.get("/client-list", requireAuth, listMyClientsController);
router.get("/client-list", verifyGateway, listMyClientsController);
router.get("/:id", requireAuth, getMyClientController);
export default router;
