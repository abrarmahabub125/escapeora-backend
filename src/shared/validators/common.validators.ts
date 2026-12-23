import { z } from "zod";
import { Types } from "mongoose";

/**
 * Reusable Zod schemas shared across feature validators.
 */
export const objectIdSchema = z
  .string()
  .trim()
  .refine((value) => Types.ObjectId.isValid(value), {
    message: "Invalid identifier",
  });

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(255, "Email must not exceed 255 characters")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address")
  .toLowerCase();

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must not exceed 72 characters")
  .regex(
    /^(?=.*\d)(?=.*[@$!%*?&]).+$/,
    "Password must contain number and special character",
  );

export const nameSchema = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^[A-Za-z]+$/, `${label} must contain only letters`)
    .min(2, `${label} must be at least 2 characters`)
    .max(50, `${label} must not exceed 50 characters`);
