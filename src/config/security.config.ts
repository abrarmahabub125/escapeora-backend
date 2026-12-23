import { rateLimit } from "express-rate-limit";
import helmet, { type HelmetOptions } from "helmet";
import { rateLimitResponse } from "../shared/http/rate-limit-response.js";
import { env } from "./env.config.js";

/* --------------------------------- Helmet --------------------------------- */
export const helmetOptions: HelmetOptions = {};
export const helmetMiddleware = helmet(helmetOptions);

/* ------------------------------ Rate limiting ----------------------------- */
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === "test" ? 1000 : 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: rateLimitResponse,
});

/** Stricter limiter for auth endpoints (brute-force guard). */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === "test" ? 1000 : 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: rateLimitResponse,
});
