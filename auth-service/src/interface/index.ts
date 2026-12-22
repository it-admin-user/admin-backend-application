export interface LoginPayload {
  userId: string;
  password: string;
}

export interface UserRecord {
  accessToken: string;
  refreshToken: string;
  id: number;
  userId: string;
  roleType: number;
}

export interface TokenPayload {
  id: number;
  user_id: string;
  role_name: string;
  role_type: number;
}
