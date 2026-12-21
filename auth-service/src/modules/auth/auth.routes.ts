import { Router } from "express";
import { validate } from "../../shared/middleware/validate.middleware";
import { loginController } from "./auth.controller";
import { loginSchema } from "./auth.validator";

const router = Router();

router.post("/login", validate(loginSchema), loginController);

export default router;
