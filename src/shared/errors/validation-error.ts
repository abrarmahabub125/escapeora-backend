import { ERROR_CODES } from "../constants/error-codes.js";
import { HTTP_STATUS } from "../constants/http-status.js";
import type { ValidationIssue } from "../types/common.types.js";
import { AppError } from "./app-error.js";

//Dedicated validation error carrying structured field-level issues.
export class ValidationError extends AppError {
  constructor(message = "Validation failed", details: ValidationIssue[] = []) {
    super(message, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.VALIDATION_ERROR,
      details,
    });
    this.name = "ValidationError";
  }
}
