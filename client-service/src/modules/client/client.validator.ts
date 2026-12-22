import * as v from "valibot";
import { UserRole } from "../../constant";

export const createClientSchema = v.object({
  accountType: v.picklist(
    [
      UserRole.CLIENT,
      UserRole.ADMIN,
      UserRole.MASTER,
      UserRole.SUB_SUPER_MASTER,
      UserRole.SUPER_MASTER,
      UserRole.SUPER_ADMIN,
    ],
    "Invalid account type"
  ),

  username: v.pipe(v.string(), v.minLength(1, "Username and password are required")),

  password: v.pipe(v.string(), v.minLength(1, "Username and password are required")),

  masterPassword: v.pipe(v.string(), v.minLength(1, "Master password is required")),

  deposit: v.optional(v.pipe(v.number(), v.minValue(0, "Deposit cannot be negative"))),
});

export const updateUserStatusSchema = v.object({
  userStatus: v.boolean("userStatus must be true or false"),
});
