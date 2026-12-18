import { Router } from "express";
import { requireAuth } from "../../shared/middleware/auth.middleware";
import {
  getLockedApplicationPermissionsController,
  manageApplicationPermissionsController,
} from "./application-permission.controller";

const router = Router();

router.get("/locked-permissions", requireAuth, getLockedApplicationPermissionsController);
router.put("/:id/application-permissions", requireAuth, manageApplicationPermissionsController);

export default router;
