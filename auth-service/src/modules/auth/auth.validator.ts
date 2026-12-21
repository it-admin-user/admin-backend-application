import * as v from "valibot";

export const loginSchema = v.object({
  userId: v.pipe(v.string(), v.minLength(3, "Minimum 3 characters required")),
  password: v.pipe(v.string(), v.minLength(8, "Password must be at least 8 characters")),
});
