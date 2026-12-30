import prisma from "../../config/prisma";
import { Prisma } from "../../generated/prisma/client";
import { NotFoundError } from "../../utils/ApiError";
import { type ChildPnlRow, findUserWithParent, sumOwnPnl, sumPnlByChild } from "./pnl.repository";

export interface PnlSummary {
  available: string;
  givenBalance: string;
  upLine: string;
  downLine: string;
  currentPnl: string;
  exposure: string;
  myPnl: string;
  parent: { id: number; username: string; accountType: string } | null;
  children: {
    id: number;
    username: string;
    accountType: string;
    userStatus: boolean;
    amount: string;
  }[];
}

interface PnlInput {
  userId: number;
  hasParent: boolean;
  partnershipPercentage: Prisma.Decimal;
  ownPnl: Prisma.Decimal | null;
  children: ChildPnlRow[];
}

// Prisma's Decimal keeps 20 significant digits, which can round large sums mid-calculation.
const Money = Prisma.Decimal.clone({ precision: 40, rounding: Prisma.Decimal.ROUND_HALF_UP });
type Money = Prisma.Decimal;

const ZERO = new Money(0);
const ONE = new Money(1);
const HIERARCHY_PATH = /^\/(\d+\/)+$/;

const toMoney = (value: Prisma.Decimal | null): Money => new Money(value?.toString() ?? 0);

// Partnership percentage as a fraction of 1.
const toShare = (percentage: Prisma.Decimal, userId: number): Money => {
  const value = toMoney(percentage);
  if (value.isNegative() || value.greaterThan(100)) {
    throw new Error(
      `User ${userId} has an invalid initial_partnership_percentage: ${value.toString()}`
    );
  }
  return value.dividedBy(100);
};

// Rounds to 2 decimals, halves away from zero, and never returns -0.
const toAmount = (value: Money): Money => {
  const rounded = value.toDecimalPlaces(2, Money.ROUND_HALF_UP);
  return rounded.isZero() ? ZERO : rounded;
};

/**
 * All amounts are from the user's side: positive = receivable (lena), negative = payable (dena).
 * pnl is from the client's side: -100 means the client lost 100.
 *
 * An agent's share w is initial_partnership_percentage / 100. The user at the top of the tree keeps
 * whatever it does not pass down (w = 1), and a client holds no share of its own P&L (w = 0).
 * For P&L p in the branch of child C:
 *   settlement with C        (1 - w_C) * -p
 *   settlement with parent   (1 - w_me) * p
 * Together they are exactly my share, (w_me - w_C) * -p, and the shares of all levels above a
 * client add up to exactly -p: nothing is counted twice.
 * Each settlement line is rounded to 2 decimals before it is added to a total. Every line is
 * counted once on each side, so the totals of all users still add up to the paisa.
 */
export const calculatePnlSummary = (input: PnlInput) => {
  const myShare = input.hasParent ? toShare(input.partnershipPercentage, input.userId) : ONE;
  const ownPnl = toMoney(input.ownPnl);

  let branchPnl = ZERO;
  let downLine = ZERO;

  const children = input.children.map((child) => {
    const childShare = toShare(child.partnershipPercentage, child.id);
    const own = toMoney(child.ownPnl);
    const below = toMoney(child.belowPnl);

    // The child settles its own P&L in full, and the part of its branch it does not keep.
    const amount = toAmount(own.plus(ONE.minus(childShare).times(below)).negated());

    branchPnl = branchPnl.plus(own).plus(below);
    downLine = downLine.plus(amount);
    return { ...child, amount };
  });

  // My own P&L as a client is settled with my parent in full.
  const upLine = toAmount(ONE.minus(myShare).times(branchPnl).plus(ownPnl));

  return {
    upLine,
    downLine: toAmount(downLine),
    currentPnl: toAmount(upLine.plus(downLine)),
    children,
  };
};

export const getMyPnlSummary = async (userId: number): Promise<PnlSummary> => {
  // One snapshot for all reads, so the totals and the per-child lines always agree.
  const { user, ownPnl, children } = await prisma.$transaction(
    async (tx) => {
      const user = await findUserWithParent(tx, userId);

      if (!user) {
        throw new NotFoundError("User not found");
      }
      // The path goes into a LIKE pattern, so it must be digits and slashes only.
      if (!HIERARCHY_PATH.test(user.hierarchy_path)) {
        throw new Error(`User ${userId} has an invalid hierarchy_path`);
      }
      const ownPnl = await sumOwnPnl(tx, userId);
      const children = await sumPnlByChild(tx, userId, user.hierarchy_path);
      return { user, ownPnl, children };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead }
  );

  const parent = user.users;
  const result = calculatePnlSummary({
    userId,
    hasParent: parent !== null,
    partnershipPercentage: user.initial_partnership_percentage,
    ownPnl,
    children,
  });

  return {
    available: user?.balance.toFixed(2),
    givenBalance: user?.initial_balance.toFixed(2),
    upLine: result.upLine.toFixed(2),
    downLine: result.downLine.toFixed(2),
    currentPnl: result.currentPnl.toFixed(2),
    exposure: "0.00", // Not calculated yet: no open bets are stored.
    // My partnership share. It equals currentPnl until settlements are recorded; taking it from
    // the rounded settlement lines keeps it from drifting from currentPnl by a paisa.
    myPnl: result.currentPnl.toFixed(2),
    parent: parent && {
      id: Number(parent.id),
      username: parent.user_id,
      accountType: parent.roles.role_name,
    },
    children: result.children.map((child) => ({
      id: child.id,
      username: child.username,
      accountType: child.accountType,
      userStatus: child.userStatus,
      amount: child.amount.toFixed(2),
    })),
  };
};
