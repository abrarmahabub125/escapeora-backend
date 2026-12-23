import { ERROR_CODES, type ErrorCode } from "../constants/error-codes.js";
import { HTTP_STATUS } from "../constants/http-status.js";
import type { ValidationIssue } from "../types/common.types.js";

export type ErrorStatus = "fail" | "error";

interface AppErrorOptions {
  statusCode?: number; // HTTP status code
  code?: ErrorCode; // Stable machine-readable code.
  isOperational?: boolean; //Operational errors are expected (bad input, missing record) — safe to expose.
  details?: ValidationIssue[]; //Structured details, e.g. validation issues.
}

/**
 * Base class for all known application errors.
 * Services throw this; controllers/services never build HTTP responses.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly status: ErrorStatus;
  public readonly isOperational: boolean;
  public readonly code: ErrorCode;
  public readonly details?: ValidationIssue[];

  constructor(message: string, options: AppErrorOptions = {}) {
    super(message);

    const statusCode = options.statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR;

    this.name = "AppError";
    this.statusCode = statusCode;
    this.status = statusCode < 500 ? "fail" : "error";
    this.code = options.code ?? ERROR_CODES.INTERNAL_SERVER_ERROR;
    this.isOperational = options.isOperational ?? true;
    this.details = options.details;

    Error.captureStackTrace(this, this.constructor);
  }
}
