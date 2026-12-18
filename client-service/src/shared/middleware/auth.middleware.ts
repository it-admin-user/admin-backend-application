import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { UserRole } from "../../constant";
import { getAccountStatus } from "../../modules/client/user.repository";
import { ForbiddenError, UnauthorizedError } from "../../utils/ApiError";

const unauthorized = (message = "Invalid or expired access token") =>
  new UnauthorizedError(message);

export const requireAuth = async (req: Request, _res: Response, next: NextFunction) => {
  const [scheme, token] = (req.get("authorization") ?? "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return next(unauthorized("Missing access token"));
  }

  let payload: string | jwt.JwtPayload;
  try {
    payload = jwt.verify(token, env.jwt.secret, { algorithms: ["HS256"] });
  } catch {
    return next(unauthorized());
  }

  if (typeof payload === "string" || payload.type === "refresh") {
    return next(unauthorized());
  }

  const id = Number(payload.sub);
  const { userId, role, roleType } = payload;
  if (!id || !userId || !role || !roleType) {
    return next(unauthorized());
  }

  if (roleType === UserRole.CLIENT) {
    return next(new ForbiddenError("Client accounts cannot use the admin panel"));
  }

  const status = await getAccountStatus(id);
  if (status === "disabled") {
    return next(new ForbiddenError("Your account is disabled"));
  }

  req.user = { id, userId, role, roleType };
  next();
};
