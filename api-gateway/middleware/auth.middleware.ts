import dotenv from "dotenv";
import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing");
}

interface CustomJwtPayload extends JwtPayload {
  role: string;
   id: string;
}

const secret = new TextEncoder().encode(JWT_SECRET);

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;

    // 1. Check Authorization header
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required",
      });
    }

    // 2. Extract token
    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Invalid authorization format",
      });
    }

    // 3. Verify JWT signature and expiry
    const payload = await jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });

    // 4. Check user identity
    if (!payload.sub) {
      return res.status(401).json({
        success: false,
        message: "Invalid token payload",
      });
    }

    const user = payload as CustomJwtPayload;

    res.locals.user = {
      id: user.sub,
      role: user.role,
    };

       req.authUser = {
      id: user.sub!,
      role: user.role,
    };

    next();


  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
}
