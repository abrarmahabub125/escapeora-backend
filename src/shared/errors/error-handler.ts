import type { ErrorRequestHandler } from "express";

import { errorNormalizer } from "./error-mapper.js";
import { errorResponse } from "../http/error-response.js";

/**
 * Central error handler — the last middleware in the stack.
 * Every error passes through the normalizer first, is logged with request
 * context, and is converted into a safe API response.
 *
 * Production never exposes stack traces, internals or non-operational messages.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const error = errorNormalizer(err);

  // Development gets extra (safe) debugging context.
  if (
    process.env.NODE_ENV === "development" ||
    process.env.NODE_ENV === "test"
  ) {
    errorResponse({
      res,
      statusCode: error.statusCode,
      status: error.status,
      message: error.message,
      code: error.code,
      errors: error.details,
      requestId: req.requestId,
    });
    return;
  }

  // Non-operational / unknown errors are masked with a generic message.
  if (!error.isOperational) {
    errorResponse({
      res,
      statusCode: 500,
      status: "error",
      message: "Internal server error",
      code: error.code,
      requestId: req.requestId,
    });
    return;
  }

  errorResponse({
    res,
    statusCode: error.statusCode,
    status: error.status,
    message: error.message,
    code: error.code,
    errors: error.details,
    requestId: req.requestId,
  });
};
