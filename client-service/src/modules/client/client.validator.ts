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

  username: v.pipe(v.string(), v.minLength(1, "Username is required")),

  password: v.pipe(v.string(), v.minLength(1, "Password is required")),

  masterPassword: v.pipe(v.string(), v.minLength(1, "Master password is required")),
});

export const updateUserStatusSchema = v.object({
  userStatus: v.boolean("userStatus must be true or false"),
});
