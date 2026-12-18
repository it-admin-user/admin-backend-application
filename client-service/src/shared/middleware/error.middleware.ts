import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env";
import { ApiError } from "../../utils/ApiError";

export const notFoundHandler = (_req: Request, res: Response) => {
  res.status(404).json({ code: 0, message: "Route not found" });
};

export const errorHandler = (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({ code: 0, message: error.message });
  }

  // Errors from express.json() (malformed JSON, payload too large, ...)
  const status = (error as { status?: number })?.status;
  if (typeof status === "number" && status >= 400 && status < 500) {
    const type = (error as { type?: string }).type;
    const message = type === "entity.parse.failed" ? "Malformed JSON body" : "Invalid request body";
    return res.status(status).json({ code: 0, message });
  }

  // Full error stays in the server log only.
  console.error("Unhandled error:", error);

  // Never send DB / internal error details to the client in production.
  if (env.isProduction) {
    return res.status(500).json({ code: 0, message: "Something went wrong" });
  }

  return res.status(500).json({
    code: 0,
    message: error instanceof Error ? error.message : "Something went wrong",
    stack: error instanceof Error ? error.stack : undefined,
  });
};
