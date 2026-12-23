import type { Error as MongooseError } from "mongoose";
import { ZodError } from "zod";

import { ERROR_CODES } from "../constants/error-codes.js";
import { HTTP_STATUS } from "../constants/http-status.js";
import { AppError } from "./app-error.js";
import { ValidationError } from "./validation-error.js";

/* ------------------------------ Type guards ------------------------------- */

interface MongoDuplicateError extends Error {
  code: number;
  keyPattern: Record<string, number>;
  keyValue?: Record<string, unknown>;
}

const isDuplicateKeyError = (err: unknown): err is MongoDuplicateError =>
  typeof err === "object" &&
  err !== null &&
  "code" in err &&
  (err as { code?: unknown }).code === 11000 &&
  "keyPattern" in err;

const isCastError = (err: unknown): err is MongooseError.CastError =>
  err instanceof Error &&
  err.name === "CastError" &&
  "path" in err &&
  "value" in err;

const isMongooseValidationError = (
  err: unknown,
): err is MongooseError.ValidationError =>
  err instanceof Error && err.name === "ValidationError" && "errors" in err;

export interface JWTError extends Error {
  name: string;
  message: string;
}

export const isJWTError = (err: unknown): err is JWTError =>
  err instanceof Error &&
  ["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(
    err.name,
  );

export const isJWTExpiredError = (err: unknown): boolean =>
  err instanceof Error && err.name === "TokenExpiredError";

const isParseFailure = (err: unknown): boolean =>
  err instanceof SyntaxError &&
  (err as { type?: string }).type === "entity.parse.failed";

const isDatabaseConnectionError = (err: unknown): boolean =>
  err instanceof Error &&
  (err.name === "MongoNetworkError" ||
    err.name === "MongoServerSelectionError" ||
    err.name === "MongoTopologyClosedError");

/* ------------------------------ Normalizers ------------------------------- */

const normalizeZodError = (err: ZodError): ValidationError =>
  new ValidationError(
    "Validation failed",
    err.issues.map((issue) => ({
      field: issue.path.join(".") || "body",
      message: issue.message,
      code: issue.code,
    })),
  );

const normalizeMongooseValidationError = (
  err: MongooseError.ValidationError,
): ValidationError =>
  new ValidationError(
    "Validation failed",
    Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
      code: "mongoose_validator_error",
    })),
  );

const normalizeCastError = (err: MongooseError.CastError): AppError =>
  new AppError(`Invalid ${err.path}`, {
    statusCode: HTTP_STATUS.BAD_REQUEST,
    code: ERROR_CODES.INVALID_OBJECT_ID,
  });

const normalizeDuplicateKeyError = (err: MongoDuplicateError): AppError => {
  const field = Object.keys(err.keyPattern)[0] ?? "field";

  return new AppError(
    `Duplicate value for ${field}. Please use another value.`,
    {
      statusCode: HTTP_STATUS.CONFLICT,
      code: ERROR_CODES.DUPLICATE_RESOURCE,
    },
  );
};

const normalizeJWTError = (err: JWTError): AppError =>
  isJWTExpiredError(err)
    ? new AppError("Token expired. Please log in again.", {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.TOKEN_EXPIRED,
      })
    : new AppError("Invalid token. Please log in again.", {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_TOKEN,
      });

const normalizeBodyParserError = (): AppError =>
  new AppError("Malformed JSON body", {
    statusCode: HTTP_STATUS.BAD_REQUEST,
    code: ERROR_CODES.INVALID_REQUEST,
  });

const normalizeDatabaseConnectionError = (): AppError =>
  new AppError("Database is temporarily unavailable", {
    statusCode: HTTP_STATUS.SERVICE_UNAVAILABLE,
    code: ERROR_CODES.DATABASE_ERROR,
  });

/**
 * Converts any thrown value into the application's internal error format.
 * This is the single place framework/library errors are translated;
 * the errorHandler only ever sees AppError instances.
 */
export const errorNormalizer = (err: unknown): AppError => {
  if (err instanceof AppError) return err;

  if (err instanceof ZodError) return normalizeZodError(err);

  if (isDuplicateKeyError(err)) return normalizeDuplicateKeyError(err);
  if (isMongooseValidationError(err))
    return normalizeMongooseValidationError(err);
  if (isCastError(err)) return normalizeCastError(err);
  if (isJWTError(err)) return normalizeJWTError(err);
  if (isParseFailure(err)) return normalizeBodyParserError();
  if (isDatabaseConnectionError(err))
    return normalizeDatabaseConnectionError();

  return new AppError("Internal server error", {
    statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    code: ERROR_CODES.INTERNAL_SERVER_ERROR,
    isOperational: false,
  });
};
