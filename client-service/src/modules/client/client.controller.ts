import type { Request, Response } from "express";
import { UnauthorizedError } from "../../utils/ApiError";
import { sendSuccess } from "../../utils/ApiResponse";
import { createUserAccount, getMyClient, listMyClients, updateUserStatus } from "./client.service";

export const createClientController = async (req: Request, res: Response) => {
  // console.log(req.body)
  if (!req.user) {
    throw new UnauthorizedError("Missing access token");
  }

  await createUserAccount(req.user, req.body);
  return sendSuccess(res, undefined, "Client created successfully", 201);
};

export const updateUserStatusController = async (req: Request<{ id: string }>, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError("Missing access token");
  }

  const data = await updateUserStatus(req.user, req.params.id, req.body?.userStatus);
  return sendSuccess(res, data, data.userStatus ? "User enabled" : "User disabled");
};

export const getLoginUserClientsListController = async (req: Request, res: Response) => {
  const data = await listMyClients(req.params.id as string);
  console.log(data);
  return sendSuccess(res, data, "Clients fetched successfully");
};

export const getMyClientController = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new UnauthorizedError("Missing access token");
  }
  const { params, query } = req;

  const data = await getMyClient(params.id as string, query);
  return sendSuccess(res, data, "Client fetched successfully");
};
