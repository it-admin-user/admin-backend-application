import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env";
import { ApiError } from "../../utils/ApiError";

type HttpError = { status?: number; type?: string; expose?: boolean };

const BODY_ERRORS: Record<string, string> = {
  "entity.parse.failed": "Malformed JSON body",
  "entity.too.large": "Request body too large",
};

const sendError = (res: Response, status: number, message: string, stack?: string): void => {
  res.status(status).json({ code: 0, message, stack });
};

export const notFoundHandler = (_req: Request, res: Response): void => {
  sendError(res, 404, "Route not found");
};

export const errorHandler = (error: unknown, req: Request, res: Response, next: NextFunction) => {
  const logError = () => console.error(`${req.method} ${req.path} failed:`, error);

  // Response already started, so let Express close the connection.
  if (res.headersSent) {
    logError();
    return next(error);
  }

  // Errors we threw on purpose.
  if (error instanceof ApiError) {
    if (error.statusCode >= 500) logError();
    return sendError(res, error.statusCode, error.message);
  }

  // Bad URL encoding, e.g. /users/%ZZ
  if (error instanceof URIError) {
    return sendError(res, 400, "Malformed URL");
  }

  // Body parser errors. `expose` keeps out errors from other services (e.g. Axios).
  const { status, type, expose } = (error ?? {}) as HttpError;
  if (expose === true && typeof status === "number" && status >= 400 && status < 500) {
    return sendError(res, status, BODY_ERRORS[type ?? ""] ?? "Invalid request body");
  }

  // Everything else is a bug or an outage. Full error stays in the server log only.
  logError();

  // Never send DB / internal error details to the client in production.
  if (env.isProduction || !(error instanceof Error)) {
    return sendError(res, 500, "Something went wrong");
  }

  return sendError(res, 500, error.message, error.stack);
};
