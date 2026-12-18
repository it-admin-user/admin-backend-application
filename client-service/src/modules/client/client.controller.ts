import type { Request, Response } from "express";
import { UnauthorizedError } from "../../utils/ApiError";
import { sendSuccess } from "../../utils/ApiResponse";
import { createUserAccount, getMyClient, listMyClients, updateUserStatus } from "./client.service";

// Express 5 forwards errors thrown in async handlers to the error middleware.
export const createClientController = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError("Missing access token");
  }
  const data = await createUserAccount(req.user, req.body ?? {});
  return sendSuccess(res, data, "Client created successfully", 201);
};

export const updateUserStatusController = async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError("Missing access token");
  }
  const data = await updateUserStatus(req.user, req.params.id, req.body?.userStatus);
  return sendSuccess(res, data, data.userStatus ? "User enabled" : "User disabled");
};

export const listMyClientsController = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError("Missing access token");
  }
  const data = await listMyClients(req.user);
  return sendSuccess(res, data, "Clients fetched successfully");
};

// Get a specific client by ID and its details if requested. The client must be in the current user's downline.
export const getMyClientController = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError("Missing access token");
  }
  const { params, query } = req;

  const data = await getMyClient(params.id as string, query);
  return sendSuccess(res, data, "Client fetched successfully");
};
