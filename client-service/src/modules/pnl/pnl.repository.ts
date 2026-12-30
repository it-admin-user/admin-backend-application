import type { Prisma } from "../../generated/prisma/client";

type Db = Prisma.TransactionClient;

export interface ChildPnlRow {
  id: number;
  username: string;
  accountType: string;
  userStatus: boolean;
  partnershipPercentage: Prisma.Decimal;
  /** P&L where the child itself is the client. */
  ownPnl: Prisma.Decimal;
  /** P&L of everyone below the child. */
  belowPnl: Prisma.Decimal;
}

interface RawChildPnlRow {
  id: bigint;
  username: string;
  accountType: string;
  userStatus: number | boolean;
  partnershipPercentage: Prisma.Decimal;
  ownPnl: Prisma.Decimal;
  belowPnl: Prisma.Decimal;
}

// `users` on a user is its parent (relation name from introspection); null at the top of the tree.
export const findUserWithParent = (db: Db, userId: number) =>
  db.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      hierarchy_path: true,
      balance: true,
      initial_balance: true,
      initial_partnership_percentage: true,
      users: { select: { id: true, user_id: true, roles: { select: { role_name: true } } } },
    },
  });

// P&L rows where the user is the client themselves (normally none for an agent).
export const sumOwnPnl = async (db: Db, userId: number): Promise<Prisma.Decimal | null> => {
  const result = await db.client_profit_loss.aggregate({
    where: { user_id: userId },
    _sum: { pnl: true },
  });
  return result._sum.pnl;
};

// One row per direct child whose branch has P&L. The child on the path comes from the client's
// hierarchy_path: under '/1/122/', the client '/1/122/127/128/' belongs to child 127.
// The prefix LIKE can use idx_users_hierarchy_path; client_profit_loss is read via idx_cpl_user.
export const sumPnlByChild = async (
  db: Db,
  userId: number,
  hierarchyPath: string
): Promise<ChildPnlRow[]> => {
  const rows = await db.$queryRaw<RawChildPnlRow[]>`
    SELECT
      c.id,
      c.user_id AS username,
      r.role_name AS accountType,
      c.user_status AS userStatus,
      c.initial_partnership_percentage AS partnershipPercentage,
      SUM(CASE WHEN b.id = c.id THEN cpl.pnl ELSE 0 END) AS ownPnl,
      SUM(CASE WHEN b.id = c.id THEN 0 ELSE cpl.pnl END) AS belowPnl
    FROM client_profit_loss cpl
    JOIN users b ON b.id = cpl.user_id
    JOIN users c ON c.id = CAST(
      SUBSTRING_INDEX(SUBSTRING(b.hierarchy_path, ${hierarchyPath.length + 1}), '/', 1) AS UNSIGNED
    )
    JOIN roles r ON r.id = c.role_type
    WHERE b.hierarchy_path LIKE ${`${hierarchyPath}%`} AND b.id <> ${userId}
    GROUP BY c.id, c.user_id, r.role_name, c.user_status, c.initial_partnership_percentage
    ORDER BY c.id`;

  return rows.map((row) => ({
    id: Number(row.id),
    username: row.username,
    accountType: row.accountType,
    userStatus: Boolean(Number(row.userStatus)),
    partnershipPercentage: row.partnershipPercentage,
    ownPnl: row.ownPnl,
    belowPnl: row.belowPnl,
  }));
};
