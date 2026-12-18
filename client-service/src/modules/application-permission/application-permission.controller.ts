import type { Request, Response } from "express";
import { BadRequestError, UnauthorizedError } from "../../utils/ApiError";
import { sendSuccess } from "../../utils/ApiResponse";
import {
  getLockedApplicationPermissions,
  manageApplicationPermissions,
} from "./application-permission.service";

// Express 5 forwards errors thrown in async handlers to the error middleware.
export const manageApplicationPermissionsController = async (
  req: Request<{ id: string }>,
  res: Response
) => {
  if (!req.user) {
    throw new UnauthorizedError("Missing access token");
  }

  const userId = Number(req.params.id);
  const permissions: number[] = req.body?.permissions;

  if (!userId || userId <= 0 || !permissions) {
    throw new BadRequestError("Invalid userId or permissions array");
  }

  const data = await manageApplicationPermissions(req.user, userId, permissions);
  return sendSuccess(res, data, "Permissions assigned successfully");
};

export const getLockedApplicationPermissionsController = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError("Missing access token");
  }

  const rawUserId = req.query.userId;
  let userId: number | undefined;
  if (rawUserId !== undefined) {
    userId = Number(rawUserId);
    if (typeof rawUserId !== "string" || !Number.isSafeInteger(userId) || userId <= 0) {
      throw new BadRequestError("Invalid userId");
    }
  }

  const lockedPermissions = await getLockedApplicationPermissions(req.user, userId);

  return sendSuccess(res, lockedPermissions, "Locked permissions retrieved successfully");
};
