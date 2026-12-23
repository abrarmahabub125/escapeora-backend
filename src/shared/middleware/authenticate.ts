import { type RequestHandler } from "express";
import jwt from "jsonwebtoken";

import { env } from "../../config/env.config.js";
import { ERROR_CODES } from "../constants/error-codes.js";
import { HTTP_STATUS } from "../constants/http-status.js";
import type { AuthUser } from "../types/common.types.js";
import { AppError } from "../errors/app-error.js";

export interface AccessTokenPayload extends AuthUser {
  iat?: number;
  exp?: number;
}

/**
 * Authentication middleware.
 * - Reads the Bearer token securely from the Authorization header.
 * - Rejects missing/malformed/expired tokens with centralized auth errors.
 * - Attaches the decoded user payload to the typed request.
 * Never leaks JWT verification internals; never logs tokens.
 */
export const authenticate: RequestHandler = (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith("Bearer ")) {
    next(
      new AppError("Authentication required. Please provide a valid token.", {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.AUTHENTICATION_REQUIRED,
      }),
    );
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();

  if (token.length === 0) {
    next(
      new AppError("Authentication required. Please provide a valid token.", {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.AUTHENTICATION_REQUIRED,
      }),
    );
    return;
  }

  try {
    const payload = jwt.verify(
      token,
      env.jwt.accessSecret,
    ) as AccessTokenPayload;

    req.user = {
      id: payload.id,
      email: payload.email,
      role: payload.role,
    };

    next();
  } catch {
    // Deliberately opaque — no internals from jsonwebtoken reach the client.
    next(
      new AppError("Invalid or expired token. Please log in again.", {
        statusCode: HTTP_STATUS.UNAUTHORIZED,
        code: ERROR_CODES.INVALID_TOKEN,
      }),
    );
  }
};
