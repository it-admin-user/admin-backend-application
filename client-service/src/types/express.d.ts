import type { AuthUser } from "../shared/middleware/auth.middleware";

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth from the verified access token. */
      user?: AuthUser;
    }
  }
}
