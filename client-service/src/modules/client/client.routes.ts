import { Router } from "express";
import { requireAuth } from "../../shared/middleware/auth.middleware";
import { validate } from "../../shared/middleware/validate.middleware";
import { verifyGateway } from "../../shared/middleware/verify-gateway.middleware";
import {
  createClientController,
  getLoginUserClientsListController,
  getMyClientController,
  updateUserStatusController,
} from "./client.controller";
import { createClientSchema, updateUserStatusSchema } from "./client.validator";

const router = Router();

//POST CREATE CLIENT API
router.post("/", requireAuth, validate(createClientSchema), createClientController);

//PUT UPDATE CLIENT API
router.patch(
  "/:id/status",
  requireAuth,
  validate(updateUserStatusSchema),
  updateUserStatusController
);

// GET CLIENT LSIT API
router.get("/client-list/:id", verifyGateway, getLoginUserClientsListController);

// GET CLIENT DETAILS API
router.get("/:id", requireAuth, getMyClientController);
export default router;
