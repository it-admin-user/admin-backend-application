import * as v from "valibot";
import { UserRole } from "../../constant";

export const createClientSchema = v.pipe(
  v.object({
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

    partnershipPercentage: v.nullish(
      v.pipe(
        v.number("partnershipPercentage must be a number"),
        v.minValue(0, "partnershipPercentage cannot be negative"),
        v.maxValue(100, "partnershipPercentage cannot be more than 100")
      ),
      0
    ),
  }),

  // CLIENT ke alawa sabke liye required
  v.forward(
    v.partialCheck(
      [["accountType"], ["partnershipPercentage"]],
      (input) => input.accountType === UserRole.CLIENT || input.partnershipPercentage >= 1,
      "partnershipPercentage is required"
    ),
    ["partnershipPercentage"]
  )
);

export const updateUserStatusSchema = v.object({
  userStatus: v.boolean("userStatus must be true or false"),
});
