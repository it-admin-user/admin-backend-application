import type { Response } from "express";

/** Sends the standard success response: { code: 1, message, data }. */
export const sendSuccess = <T>(res: Response, data: T, message: string, statusCode = 200) =>
  res.status(statusCode).json({ code: 1, message, data });
