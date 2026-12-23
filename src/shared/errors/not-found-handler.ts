import type { RequestHandler } from "express";

import { ERROR_CODES } from "../constants/error-codes.js";
import { HTTP_STATUS } from "../constants/http-status.js";
import { AppError } from "./app-error.js";

/**
 * Any unmatched route becomes a 404 AppError that flows through the
 * centralized error pipeline — no duplicate response formatting here.
 */
export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(
    new AppError(`Can't find ${req.originalUrl} on this server`, {
      statusCode: HTTP_STATUS.NOT_FOUND,
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
    }),
  );
};
