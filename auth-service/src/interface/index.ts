export interface LoginPayload {
  userId: string;
  password: string;
}

export interface UserRecord {
  id: number;
  user_id: string;
  password_hash: string;
  role_id: number;
  role_name: string;
  role_type: number;
  user_status: boolean;
  created_at: Date | null;
  updated_at: Date | null;
}
