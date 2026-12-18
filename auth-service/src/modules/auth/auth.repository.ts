import prisma from "../../config/prisma";
import type { UserRecord } from "../../interface";

export const findUserByUserId = async (userId: string): Promise<UserRecord | null> => {
  const user = await prisma.users.findUnique({
    where: { user_id: userId },
    select: {
      id: true,
      user_id: true,
      password_hash: true,
      role_type: true,
      user_status: true,
      created_at: true,
      updated_at: true,
      roles: { select: { id: true, role_name: true } },
    },
  });
  if (!user) {
    return null;
  }

  return {
    id: Number(user.id),
    user_id: user.user_id,
    password_hash: user.password_hash,
    role_id: user.role_type,
    role_name: user.roles.role_name,
    role_type: user.roles.id,
    user_status: user.user_status,
    created_at: user.created_at,
    updated_at: user.updated_at,
  };
};
