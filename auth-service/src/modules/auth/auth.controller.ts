import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/ApiResponse";
import { login } from "./auth.service";

export const loginController = async (req: Request, res: Response) => {
  const data = await login(req.body);
  return sendSuccess(res, data, "Login successful");
};
