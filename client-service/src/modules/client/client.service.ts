import bcrypt from "bcryptjs";
import { env } from "../../config/env";
import { SAME_RANK_CREATORS, USERNAME_PATTERN } from "../../constant";
import type { AuthUser, CreatedUser, CreateUserPayload } from "../../interface";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../utils/ApiError";

import {
  createUser,
  findChildUsers,
  findDownlineUser,
  findPasswordHash,
  findRoleByType,
  findUserByUsername,
  setUserActive,
} from "./user.repository";

export const createUserAccount = async (creator: AuthUser, payload: CreateUserPayload) => {
  const { accountType, username, password, masterPassword, deposit } = payload;

  if (!username || !password) {
    throw new BadRequestError("Account type, username and password are required");
  }

  if (!masterPassword) {
    throw new BadRequestError("Master password is required");
  }

  const creatorHash = await findPasswordHash(creator.id);
  if (!creatorHash || !(await bcrypt.compare(masterPassword, creatorHash))) {
    throw new ForbiddenError("Invalid master password");
  }

  if (!USERNAME_PATTERN.test(username)) {
    throw new BadRequestError(
      "Username must be 3-50 characters: letters, numbers, underscore or dot"
    );
  }

  const role = await findRoleByType(accountType!);
  if (!role) {
    throw new BadRequestError("Invalid account type");
  }

  const isLowerRank = role.id > creator.roleType;
  const isAllowedSameRank =
    role.id === creator.roleType && SAME_RANK_CREATORS.includes(creator.roleType);
  if (!isLowerRank && !isAllowedSameRank) {
    throw new ForbiddenError(`You are not allowed to create a ${role.role_name} account`);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);

  let created: CreatedUser;
  try {
    created = await createUser({
      username,
      passwordHash,
      roleId: role.id,
      parentId: creator.id,
      deposit: deposit?.toString() ?? "0",
    });
  } catch (error) {
    if (error) {
      throw new ConflictError("Username already exists");
    }
    throw error;
  }

  return {
    id: created.id,
    username,
    accountType: role.role_name,
    balance: deposit,
    parentId: creator.id,
    hierarchyPath: created.hierarchyPath,
  };
};

export const updateUserStatus = async (
  actor: AuthUser,
  rawTargetId: string,
  userStatus: boolean
) => {
  const targetId = Number(rawTargetId);

  // Comes straight from the request body; a missing value must not silently disable the user.
  if (typeof userStatus !== "boolean") {
    throw new BadRequestError("userStatus must be true or false");
  }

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

export const listMyClients = async (currentUser: AuthUser) => {
  const rows = await findChildUsers(currentUser.id);
  return rows.map((row) => ({
    id: row.id,
    username: row.user_id,
    accountType: row.role_name,
    roleType: row.role_type,
    balance: row.balance,
    userStatus: row.user_status,
    createdAt: row.created_at,
  }));
};

export const getMyClient = async (childUserId: string, query: { details?: string }) => {
  // const clientId = (childUserId);
  // if (!clientId) throw new NotFoundError("Client not found");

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
      betLock: client.bet_lock,
      hierarchyPath: client.hierarchy_path,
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
