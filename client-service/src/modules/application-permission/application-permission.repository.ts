import prisma from "../../config/prisma";
import { UserRole } from "../../constant";
import type { Prisma } from "../../generated/prisma/client";
import type { AuthUser } from "../../interface";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../utils/ApiError";

type Db = Prisma.TransactionClient;

const parsePermissionIds = (value: unknown): number[] => {
  let parsed = value;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter((id): id is number => Number.isSafeInteger(id) && id > 0);
};

const normalize = (ids: number[]): number[] => [...new Set(ids)].sort((a, b) => a - b);

const findUserPermissionIds = async (db: Db, userId: number): Promise<number[]> => {
  const rows = await db.user_permissions.findMany({
    where: { user_id: userId },
    select: { permission_id: true },
  });
  return normalize(rows.flatMap((row) => parsePermissionIds(row.permission_id)));
};

// Keeps exactly one row per user: updates the first row, removes any extras.
const saveUserPermissionIds = async (
  db: Db,
  userId: number,
  permissionIds: number[],
  grantedBy: number
): Promise<void> => {
  const existing = await db.user_permissions.findFirst({
    where: { user_id: userId },
    select: { id: true },
    orderBy: { id: "asc" },
  });

  if (!existing) {
    await db.user_permissions.create({
      data: { user_id: userId, granted_by: grantedBy, permission_id: permissionIds },
    });
    return;
  }

  await db.user_permissions.update({
    where: { id: existing.id },
    data: { permission_id: permissionIds, granted_by: grantedBy, updated_at: new Date() },
  });
  await db.user_permissions.deleteMany({
    where: { user_id: userId, id: { not: existing.id } },
  });
};

// Removes permissions the target no longer has from every user below it.
const revokeFromDescendants = async (
  db: Db,
  targetUserId: number,
  permissionIds: number[]
): Promise<void> => {
  const rows = await db.$queryRaw<{ id: bigint; permission_id: unknown }[]>`
    SELECT up.id, up.permission_id
    FROM user_permissions up
    JOIN users u ON u.id = up.user_id
    WHERE up.user_id <> ${targetUserId}
      AND u.hierarchy_path LIKE CONCAT('%/', ${targetUserId}, '/%')
    FOR UPDATE`;

  const allowed = new Set(permissionIds);
  // Rows that end up with the same list are updated in one query.
  const updates = new Map<string, { ids: number[]; rowIds: bigint[] }>();

  for (const row of rows) {
    const current = parsePermissionIds(row.permission_id);
    const kept = normalize(current.filter((id) => allowed.has(id)));
    if (kept.length === current.length) {
      continue;
    }
    const key = JSON.stringify(kept);
    const group = updates.get(key) ?? { ids: kept, rowIds: [] };
    group.rowIds.push(row.id);
    updates.set(key, group);
  }

  for (const { ids, rowIds } of updates.values()) {
    await db.user_permissions.updateMany({
      where: { id: { in: rowIds } },
      data: { permission_id: ids, updated_at: new Date() },
    });
  }
};

export const assignPermissions = async (
  loggedInUser: AuthUser,
  targetUserId: number,
  permissionIds: number[]
): Promise<void> => {
  const ids = normalize(permissionIds);

  await prisma.$transaction(
    async (tx) => {
      const [target] = await tx.$queryRaw<{ id: bigint; parent_id: bigint | null }[]>`
        SELECT id, parent_id FROM users WHERE id = ${targetUserId} FOR UPDATE`;
      if (!target) {
        throw new NotFoundError("User not found");
      }

      if (Number(target.parent_id) !== loggedInUser.id) {
        throw new ForbiddenError("You cannot manage this user's permissions");
      }

      if (ids.length > 0) {
        // The JSON column has no foreign key, so existence is checked here.
        const existing = await tx.permissions.count({ where: { id: { in: ids } } });
        if (existing !== ids.length) {
          throw new BadRequestError("Invalid permission IDs");
        }

        if (loggedInUser.roleType !== UserRole.SUPER_ADMIN) {
          const allowed = new Set(await findUserPermissionIds(tx, loggedInUser.id));
          if (!ids.every((id) => allowed.has(id))) {
            throw new ForbiddenError("You cannot grant permissions you do not have");
          }
        }
      }

      await saveUserPermissionIds(tx, targetUserId, ids, loggedInUser.id);
      await revokeFromDescendants(tx, targetUserId, ids);
    },
    { timeout: 15_000 }
  );
};

export const findParentId = async (userId: number): Promise<number | null | undefined> => {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: { parent_id: true },
  });
  if (!user) {
    return undefined;
  }
  return user.parent_id === null ? null : Number(user.parent_id);
};

export const fetchLockedPermissionsForUser = async (userId: number): Promise<number[]> =>
  findUserPermissionIds(prisma, userId);
