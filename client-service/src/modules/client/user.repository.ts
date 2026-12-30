import prisma from "../../config/prisma";
import { UserRole } from "../../constant";
import type { roles } from "../../generated/prisma/client";
import type {
  AccountStatus,
  ChildListResponse,
  DownlineUserRecord,
  NewUserRecord,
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

export const checkCurrentRoleCredit = async (userId: number): Promise<number> => {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: { partnership_percentage: true },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return user.partnership_percentage.toNumber();
};
export const checkCurrentRolebalance = async (userId: number): Promise<number> => {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: { balance: true },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return user.balance.toNumber();
};

export const findPasswordHash = async (userId: number): Promise<string | null> => {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: { password_hash: true },
  });
  return user?.password_hash ?? null;
};

export const createUser = async (client: NewUserRecord): Promise<void> =>
  prisma.$transaction(async (tx) => {
    const hasParent = await tx.users.findUnique({
      where: { id: client.parentId },
      select: { hierarchy_path: true, initial_partnership_percentage: true },
    });

    // Creating a client does not reduce the parent's percentage.
    const isClient = client.roleId === UserRole.CLIENT;
    const deduct = isClient ? 0 : client.partnershipPercentage;

    const result = await tx.users.updateMany({
      where: {
        id: client.parentId,
        balance: { gte: client.deposit },
        partnership_percentage: { gte: deduct },
      },
      data: {
        balance: { decrement: client.deposit },
        partnership_percentage: { decrement: deduct },
      },
    });
    if (result.count === 0) {
      throw new Error("Parent not found or not enough balance or partnership percentage");
    }

    if (!hasParent?.hierarchy_path) {
      throw new UnauthorizedError("Your account no longer exists");
    }

    // A client always gets the parent's initial percentage.
    const percentage = isClient
      ? hasParent.initial_partnership_percentage
      : client.partnershipPercentage;

    const user = await tx.users.create({
      data: {
        user_id: client.username,
        password_hash: client.passwordHash,
        role_type: client.roleId,
        parent_id: client.parentId,
        hierarchy_path: "",
        balance: client.deposit,
        initial_balance: client.deposit,
        partnership_percentage: percentage,
        initial_partnership_percentage: percentage,
      },
      select: { id: true },
    });

    await tx.users.update({
      where: { id: user.id },
      data: { hierarchy_path: `${hasParent.hierarchy_path}${user.id}/` },
    });
  });

export const getAccountStatus = async (userId: number): Promise<AccountStatus> => {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: { user_status: true },
  });

  return user!.user_status ? "active" : "disabled";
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

export const findChildUsers = async (parentId: number): Promise<ChildListResponse[]> => {
  const users = await prisma.users.findMany({
    where: { parent_id: parentId },
    orderBy: { id: "desc" },
    select: {
      id: true,
      user_id: true,
      balance: true,
      initial_balance: true,
      partnership_percentage: true,
      user_status: true,
      created_at: true,
      roles: { select: { id: true, role_name: true } },
    },
  });

  // Total profit (+) or loss (-) of each user.
  const pnlRows = await prisma.client_profit_loss.groupBy({
    by: ["user_id"],
    where: { user_id: { in: users.map((user) => user.id) } },
    _sum: { pnl: true },
  });
  const pnlByUser = new Map(pnlRows.map((row) => [row.user_id, row._sum.pnl]));

  return users.map((user) => ({
    id: Number(user.id),
    user_id: user.user_id,
    role_name: user.roles.role_name,
    role_type: user.roles.id,
    balance: user.balance.toFixed(2),
    // Only for users that have an entry in client_profit_loss.
    available_balance: pnlByUser.get(user.id)?.plus(user.balance).toFixed(2) ?? null,
    current_pnl: pnlByUser.get(user.id)?.toFixed(2) ?? null,
    partnership_percentage: user.partnership_percentage,
    initial_balance: user?.initial_balance.toFixed(2),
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

  // findMany with `in` does not keep the input order, so restore hierarchy order
  const userById = new Map(users.map((user) => [Number(user.id), user.user_id]));
  return userIds.filter((id) => userById.has(id)).map((id) => ({ id, user_id: userById.get(id)! }));
};

export const findUserByUsername = async (username: string): Promise<ChildListResponse | null> => {
  const user = await prisma.users.findUnique({
    where: { user_id: username },
    select: {
      id: true,
      user_id: true,
      hierarchy_path: true,
      balance: true,
      initial_balance: true,
      partnership_percentage: true,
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
    hierarchyPath: parentUserList,
    role_name: user.roles.role_name,
    role_type: user.roles.id,
    balance: user.balance.toFixed(2),
    partnership_percentage: user?.partnership_percentage,
    initial_balance: user?.initial_balance.toFixed(2),
    user_status: user.user_status,
    betLock: user.bet_lock,
    created_at: user.created_at,
  };
};
