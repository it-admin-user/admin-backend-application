export enum UserRole {
  SUPER_ADMIN = 1,
  ADMIN = 2,
  SUPER_MASTER = 3,
  SUB_SUPER_MASTER = 4,
  MASTER = 5,
  CLIENT = 6,
}

export const USERNAME_PATTERN = /^[a-zA-Z0-9_.]{3,50}$/;

export const SAME_RANK_CREATORS: number[] = [UserRole.ADMIN, UserRole.SUPER_MASTER];
