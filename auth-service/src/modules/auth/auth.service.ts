import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { UserRole } from "../../constant";
import type { LoginPayload, UserRecord } from "../../interface";
import { ApiError, BadRequestError, ForbiddenError, UnauthorizedError } from "../../utils/ApiError";
import { findUserByUserId } from "./auth.repository";

export { ApiError as AuthError };

const signAccessToken = (user: UserRecord) =>
  jwt.sign(
    { sub: String(user.id), userId: user.user_id, role: user.role_name, roleType: user.role_type },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn as jwt.SignOptions["expiresIn"] }
  );

const signRefreshToken = (user: UserRecord) =>
  jwt.sign({ sub: String(user.id), type: "refresh" }, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiresIn as jwt.SignOptions["expiresIn"],
  });

export const login = async (payload: LoginPayload) => {
  const { password, userId } = payload;

  if (!userId || !password) {
    throw new BadRequestError("User ID and password are required");
  }

  const user = await findUserByUserId(userId);
  if (!user) {
    throw new UnauthorizedError("user not found");
  }

  const isValidPassword = await bcrypt.compare(password, user.password_hash);
  if (!isValidPassword) {
    throw new UnauthorizedError("Invalid userId or password");
  }

  if (user.role_type === UserRole.CLIENT) {
    throw new ForbiddenError("Client accounts cannot log in to the admin panel");
  }

  if (!user.user_status) {
    throw new ForbiddenError("Your account is disabled");
  }

  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
    id: user.id,
    userId: user.user_id,
    roleType: user.role_type,
  };
};
