import cors, { type CorsOptions } from "cors";
import { env } from "./env.config.js";

// Strict CORS configuration : Never uses `origin: "*"` when credentials are involved — the browser rejects the combination, and it would be insecure regardless.
const allowAll = env.corsOrigins.includes("*");

export const corsOptions: CorsOptions = {
  origin: allowAll ? true : env.corsOrigins,
  credentials: !allowAll,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
  maxAge: 86400,
};

export const corsMiddleware = cors(corsOptions);
