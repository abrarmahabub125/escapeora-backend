import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });

const environmentSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().min(1).optional(),
  ),
  JWT_ACCESS_SECRET: z
    .string()
    .trim()
    .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
  JWT_REFRESH_SECRET: z
    .string()
    .trim()
    .min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
  JWT_ACCESS_EXPIRES_IN: z.string().trim().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().trim().default("7d"),
  CORS_ORIGIN: z
    .string()
    .trim()
    .default("*")
    .transform((value) =>
      value === "*"
        ? ["*"]
        : value
            .split(",")
            .map((origin) => origin.trim())
            .filter(Boolean),
    ),
});

const result = environmentSchema.safeParse(process.env);

if (!result.success) {
  const details = result.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration: ${details}`);
}

const values = result.data;

export const env = {
  nodeEnv: values.NODE_ENV,
  port: values.PORT,
  mongoUri: values.MONGODB_URI,
  jwt: {
    accessSecret: values.JWT_ACCESS_SECRET,
    refreshSecret: values.JWT_REFRESH_SECRET,
    accessExpiresIn: values.JWT_ACCESS_EXPIRES_IN,
    refreshExpiresIn: values.JWT_REFRESH_EXPIRES_IN,
  },
  corsOrigins: values.CORS_ORIGIN,
} as const;

export type Environment = typeof env;

export const isProduction = env.nodeEnv === "production";
export const isDevelopment = env.nodeEnv === "development";
export const isTest = env.nodeEnv === "test";

export default env;
