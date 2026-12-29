import type { Prisma } from "../generated/prisma/client";

export interface CreateClientPayload {
  accountType: number;
  username: string;
  password: string;
  masterPassword: string;
  deposit?: number;
  initialbalance?: number;
  partnershipPercentage: number;
}

export interface ChildListResponse {
  id: number;
  user_id: string;
  role_name: string;
  role_type: number;
  balance: string;
  initial_balance: string;
  available_balance?: string | null;
  current_pnl?: string | null;
  partnership_percentage?: Prisma.Decimal;
  user_status: boolean;
  created_at: Date | null;
  betLock?: boolean | null;
  hierarchyPath?: { id: number; user_id: string }[];
}
export interface NewUserRecord {
  username: string;
  passwordHash: string;
  roleId: number;
  parentId: number;
  deposit: string;
  partnershipPercentage: number;
  initialBalance: string;
}

export interface ClientdUserRecord {
  id: number;
  user_id: string;
  role_name: string;
  role_type: number;
  balance: string;
  user_status: boolean;
  created_at: Date | null;
  bet_lock: boolean | null;
  hierarchy_path: { id: number; user_id: string }[];
}

export interface DownlineUserRecord {
  id: number;
  user_id: string;
  user_status: boolean;
}

export type AccountStatus = "active" | "disabled";
