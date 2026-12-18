import prisma from "../../config/prisma";
import type { roles } from "../../generated/prisma/client";
import type {
  AccountStatus,
  ChildUserRecord,
  CreatedUser,
  DownlineUserRecord,
  NewClient,
} from "../../interface";
import { UnauthorizedError } from "../../utils/ApiError";

export const findRoleByType = async (roleType: number): Promise<roles | null> => {
  if (!roleType) {
    return null;
  }
  return prisma.roles.findUnique({
    where: { id: roleType },
  });
};

export const findPasswordHash = async (userId: number): Promise<string | null> => {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: { password_hash: true },
  });
  return user?.password_hash ?? null;
};

export const createUser = async (client: NewClient): Promise<CreatedUser> =>
  prisma.$transaction(async (tx) => {
    const parent = await tx.users.findUnique({
      where: { id: client.parentId },
      select: { hierarchy_path: true },
    });
    if (!parent?.hierarchy_path) {
      throw new UnauthorizedError("Your account no longer exists");
    }

    const user = await tx.users.create({
      data: {
        user_id: client.username,
        password_hash: client.passwordHash,
        role_type: client.roleId,
        parent_id: client.parentId,
        hierarchy_path: "",
        balance: client.deposit,
      },
      select: { id: true },
    });

    const id = Number(user.id);
    const hierarchyPath = `${parent.hierarchy_path}${id}/`;

    await tx.users.update({
      where: { id: user.id },
      data: { hierarchy_path: hierarchyPath },
    });

    return { id, hierarchyPath };
  });

export const getAccountStatus = async (userId: number): Promise<AccountStatus> => {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: { user_status: true },
  });
  if (!user) {
    return "missing";
  }

  return user.user_status ? "active" : "disabled";
};

export const findDownlineUser = async (
  actorId: number,
  targetId: number
): Promise<DownlineUserRecord | null> => {
  if (!Number.isSafeInteger(targetId)) {
    return null;
  }
  const user = await prisma.users.findFirst({
    where: {
      id: targetId,
      NOT: { id: actorId },
      hierarchy_path: { contains: `/${actorId}/` },
    },
    select: { id: true, user_id: true, user_status: true },
  });
  if (!user) {
    return null;
  }
  return { id: Number(user.id), user_id: user.user_id, user_status: user.user_status };
};

export const findChildUsers = async (parentId: number): Promise<ChildUserRecord[]> => {
  const users = await prisma.users.findMany({
    where: { parent_id: parentId },
    orderBy: { id: "desc" },
    select: {
      id: true,
      user_id: true,
      balance: true,
      user_status: true,
      created_at: true,
      roles: { select: { id: true, role_name: true } },
    },
  });

  return users.map((user) => ({
    id: Number(user.id),
    user_id: user.user_id,
    role_name: user.roles.role_name,
    role_type: user.roles.id,
    balance: user.balance.toFixed(2),
    user_status: user.user_status,
    created_at: user.created_at,
  }));
};

export const setUserActive = async (userId: number, userStatus: boolean): Promise<void> => {
  await prisma.users.update({
    where: { id: userId },
    data: { user_status: userStatus },
  });
};

const getUserNameByhierarchyPath = async (
  hierarchyPath: string
): Promise<{ id: number; user_id: string }[]> => {
  const userIds = hierarchyPath
    .split("/")
    .filter((id) => id !== "")
    .map(Number);

  const users = await prisma.users.findMany({
    where: { id: { in: userIds } },
    select: { id: true, user_id: true },
  });
  return users.map((user) => ({ ...user, id: Number(user.id) }));
};

export const findUserByUsername = async (username: string): Promise<ChildUserRecord | null> => {
  const user = await prisma.users.findUnique({
    where: { user_id: username },
    select: {
      id: true,
      user_id: true,
      hierarchy_path: true,
      balance: true,
      user_status: true,
      created_at: true,
      bet_lock: true,
      roles: { select: { id: true, role_name: true } },
    },
  });

  if (!user) {
    return null;
  }
  const parentUserList = await getUserNameByhierarchyPath(user.hierarchy_path);
  return {
    id: Number(user.id),
    user_id: user.user_id,
    hierarchy_path: parentUserList,
    role_name: user.roles.role_name,
    role_type: user.roles.id,
    balance: user.balance.toFixed(2),
    user_status: user.user_status,
    bet_lock: user.bet_lock,
    created_at: user.created_at,
  };
};
