import type { Request, Response } from "express";
import { UnauthorizedError } from "../../utils/ApiError";
import { sendSuccess } from "../../utils/ApiResponse";
import { getMyPnlSummary } from "./pnl.service";

export const getMyPnlSummaryController = async (req: Request, res: Response) => {
  // Only the id from the verified access token is used, never one from the request.
  const userId = Number(req.user?.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new UnauthorizedError("Missing access token");
  }

  const data = await getMyPnlSummary(userId);
  return sendSuccess(res, data, "P&L summary fetched successfully");
};
