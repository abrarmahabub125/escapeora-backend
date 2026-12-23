import type {
  ErrorResponse,
  ErrorResponseOptions,
} from "../types/response-types.js";

/**
 * Centralized error response formatter. Used exclusively by the errorHandler
 * so the API never leaks inconsistent error envelopes.
 */
export const errorResponse = ({
  res,
  statusCode,
  status,
  message,
  code,
  errors,
  requestId,
}: ErrorResponseOptions): void => {
  const body: ErrorResponse = {
    success: false,
    statusCode,
    status,
    message,
    ...(code !== undefined && { code }),
    ...(errors !== undefined && errors.length > 0 && { errors }),
    ...(requestId !== undefined && { requestId }),
  };

  res.status(statusCode).json(body);
};
