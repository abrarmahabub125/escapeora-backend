// Augmented Express Request — populated by common/middleware.
import "express";
import type { AuthUser } from "./common.types.ts";

declare module "express-serve-static-core" {
  interface Request {
    /** Unique, sanitized request ID. */
    requestId?: string;
    /** Decoded authenticated user. */
    user?: AuthUser;
  }
}
