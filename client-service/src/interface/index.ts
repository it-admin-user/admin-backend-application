export interface CreateUserPayload {
  accountType: number;
  username: string;
  password: string;
  masterPassword: string;
  deposit?: number;
}

export interface NewClient {
  username: string;
  passwordHash: string;
  roleId: number;
  parentId: number;
  deposit: string;
}

export interface CreatedUser {
  id: number;
  hierarchyPath: string;
}

export interface ChildUserRecord {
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

export interface AuthUser {
  id: number;
  userId: string;
  role: string;
  roleType: number;
}
