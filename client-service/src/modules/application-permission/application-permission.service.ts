import type { AuthUser } from "../../interface";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../utils/ApiError";
import {
  assignPermissions,
  fetchLockedPermissionsForUser,
  findParentId,
} from "./application-permission.repository";

export const manageApplicationPermissions = async (
  loggedInUser: AuthUser,
  targetUserId: number,
  permissionIds: number[]
) => {
  if (targetUserId === loggedInUser.id) {
    throw new BadRequestError("You cannot change your own permissions");
  }

  await assignPermissions(loggedInUser, targetUserId, permissionIds);

  return { id: targetUserId, permissions: permissionIds };
};

export const getLockedApplicationPermissions = async (
  loggedInUser: AuthUser,
  targetUserId?: number
) => {
  if (targetUserId === loggedInUser.id) {
    return fetchLockedPermissionsForUser(loggedInUser.id);
  }

  const parentId = await findParentId(targetUserId!);
  if (parentId === undefined) {
    throw new NotFoundError("User not found");
  }
  if (parentId !== loggedInUser.id) {
    throw new ForbiddenError("You cannot view this user's permissions");
  }

  return fetchLockedPermissionsForUser(targetUserId!);
};
