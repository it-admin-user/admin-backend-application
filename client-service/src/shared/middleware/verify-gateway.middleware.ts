import { timingSafeEqual } from "crypto";
import type { NextFunction, Request, Response } from "express";

export function verifyGateway(req: Request, res: Response, next: NextFunction) {
  const receivedSecret = req.headers["x-internal-secret"];
  const userId = req.headers["x-user-id"];
  const userRole = req.headers["x-user-role"];
  const expectedSecret = process.env.INTERNAL_SERVICE_SECRET;

  console.log("receivedSecret", receivedSecret);
  console.log("expectedSecret", expectedSecret);

  console.log("Received User ID:", userId);
  console.log("Received User Role:", userRole);

  // Check secret exists
  if (typeof receivedSecret !== "string" || !expectedSecret) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: Gateway access only",
    });
  }

  // Compare secrets securely
  const received = Buffer.from(receivedSecret);
  const expected = Buffer.from(expectedSecret);

  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return res.status(403).json({
      success: false,
      message: "Invalid Gateway credentials",
    });
  }
  req.user = {
    id: userId,
    role: userRole,
  };
  next();
}
