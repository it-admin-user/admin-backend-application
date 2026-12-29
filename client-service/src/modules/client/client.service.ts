import bcrypt from "bcryptjs";
import { env } from "../../config/env";
import { SAME_RANK_CREATORS, UserRole } from "../../constant";
import type { CreateClientPayload } from "../../interface";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../utils/ApiError";
import {
  checkCurrentRolebalance,
  checkCurrentRoleCredit,
  createUser,
  findChildUsers,
  findDownlineUser,
  findPasswordHash,
  findRoleByType,
  findUserByUsername,
  setUserActive,
} from "./user.repository";

export const createUserAccount = async (
  currentCreator: { id: number; roleType: number },
  payload: CreateClientPayload
): Promise<void> => {
  const {
    accountType,
    username,
    password,
    masterPassword,
    deposit,
    initialbalance,
    partnershipPercentage,
  } = payload;

  const creatorHash = await findPasswordHash(currentCreator.id);
  if (!creatorHash || !(await bcrypt.compare(masterPassword, creatorHash))) {
    throw new ForbiddenError("Invalid master password");
  }

  const role = await findRoleByType(accountType!);
  if (!role) {
    throw new BadRequestError("Invalid account type");
  }

  const currentLoginUserAvelaibleBalance = await checkCurrentRolebalance(currentCreator.id);
  console.log("deposit", deposit);
  console.log("currentLoginUserAvelaibleBalance", currentLoginUserAvelaibleBalance);
  if (deposit! > currentLoginUserAvelaibleBalance) {
    throw new ForbiddenError(
      `You can give a maximum of ${deposit}. You cannot give more than your parent balance.`
    );
  }

  const currentPercentage = await checkCurrentRoleCredit(currentCreator.id);

  if (partnershipPercentage > currentPercentage) {
    throw new ForbiddenError(`You can give a maximum of ${currentPercentage}%`);
  }

  const isLowerRank = role.id > currentCreator.roleType;
  const isAllowedSameRank =
    role.id === currentCreator.roleType && SAME_RANK_CREATORS.includes(currentCreator.roleType);
  if (!isLowerRank && !isAllowedSameRank) {
    throw new ForbiddenError(`You are not allowed to create a ${role.role_name} account`);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  try {
    await createUser({
      username,
      passwordHash,
      roleId: role.id,
      parentId: currentCreator.id,
      partnershipPercentage:
        role.id === UserRole.CLIENT ? currentPercentage : partnershipPercentage,
      deposit: deposit?.toString() ?? "0",
      initialBalance: initialbalance?.toString() ?? "0",
    });
  } catch (error) {
    if (error) {
      throw new ConflictError("Username already exists");
    }
  }
};

export const updateUserStatus = async (
  actor: { id: number; roleType: number },
  rawTargetId: string,
  userStatus: boolean
) => {
  const targetId = Number(rawTargetId);

  if (targetId === actor.id) {
    throw new BadRequestError("You cannot change your own status");
  }

  const target = await findDownlineUser(actor.id, targetId);
  if (!target) {
    throw new NotFoundError("User not found in your downline");
  }

  await setUserActive(target.id, userStatus);

  return { id: target.id, userName: target.user_id, userStatus };
};

export const listMyClients = async (username: string) => {
  const parent = await findUserByUsername(username);
  if (!parent) {
    throw new NotFoundError("User not found");
  }

  const rows = await findChildUsers(parent.id);
  return rows.map((row) => ({
    id: row.id,
    username: row.user_id,
    accountType: row.role_name,
    roleType: row.role_type,
    balance: row.balance,
    initialBalance: row?.initial_balance,
    partnershipPercentage: row?.partnership_percentage,
    pendingBalance: (-Number(row.initial_balance)).toFixed(2),
    availableBalance: row.available_balance,
    currentPnl: row.current_pnl,
    userStatus: row.user_status,
    createdAt: row.created_at,
  }));
};

export const getMyClient = async (childUserId: string, query: { details?: string }) => {
  const client = await findUserByUsername(childUserId);
  if (!client) {
    throw new NotFoundError("Client not found");
  }

  if (query?.details) {
    return {
      id: client.id,
      userName: client.user_id,
      clientName: client.user_id,
      accountType: client.role_name,
      roleType: client.role_type,
      balance: client.balance,
      userStatus: client.user_status,
      createdAt: client.created_at,
      betLock: client.betLock!,
      hierarchyPath: client.hierarchyPath,
    };
  }

  return {
    id: client.id,
    userName: client.user_id,
    accountType: client.role_name,
    roleType: client.role_type,
    balance: client.balance,
    userStatus: client.user_status,
    createdAt: client.created_at,
  };
};
