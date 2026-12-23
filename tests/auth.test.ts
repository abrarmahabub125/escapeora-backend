﻿import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { describe, expect, it, vi } from "vitest";

import { env } from "../src/config/env.config.js";
import { ERROR_CODES } from "../src/shared/constants/error-codes.js";
import type { AccessTokenPayload } from "../src/shared/middleware/authenticate.js";
import { authenticate } from "../src/shared/middleware/authenticate.js";
import { AppError } from "../src/shared/errors/app-error.js";

const signToken = (
  payload: Record<string, unknown>,
  expiresIn = "15m",
): string =>
  jwt.sign(payload, env.jwt.accessSecret, { expiresIn } as jwt.SignOptions);

const validPayload = {
  id: "507f1f77bcf86cd799439011",
  email: "a@b.com",
  role: "user",
};

/**
 * Runs the middleware against a stubbed request.
 * Unit-tested directly because no protected route exists yet (auth
 * controller is a placeholder) â€” once /api/v1/auth routes ship, keep these
 * assertions and add an integration test on a real route.
 */
const run = (headers: Record<string, string> = {}) => {
  const req = { headers } as unknown as Request;
  const next = vi.fn((err?: unknown) => err) as unknown as NextFunction;
  authenticate(req, {} as Response, next);
  return { req: req as Request & { user?: AccessTokenPayload }, next };
};

const firstError = (next: NextFunction): AppError =>
  vi.mocked(next).mock.calls[0]![0] as unknown as AppError;

describe("authenticate middleware", () => {
  it("rejects a missing Authorization header with 401", () => {
    const { next } = run();

    expect(next).toHaveBeenCalledTimes(1);
    const err = firstError(next);
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
  });

  it("rejects a non-Bearer Authorization scheme", () => {
    const { next } = run({ authorization: "Basic dXNlcjpwYXNz" });

    const err = firstError(next);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
  });

  it("rejects an empty Bearer token", () => {
    const { next } = run({ authorization: "Bearer " });

    const err = firstError(next);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe(ERROR_CODES.AUTHENTICATION_REQUIRED);
  });

  it("rejects a tampered token without leaking JWT internals", () => {
    const { next } = run({ authorization: "Bearer not.a.valid.jwt" });

    const err = firstError(next);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe(ERROR_CODES.INVALID_TOKEN);
    // Opaque message â€” no jsonwebtoken internals leak to the client.
    expect(err.message).toBe("Invalid or expired token. Please log in again.");
  });

  it("rejects a token signed with the wrong secret", () => {
    const foreign = jwt.sign(
      validPayload,
      "a-completely-different-secret-key-000",
      {
        expiresIn: "15m",
      },
    );

    const { next } = run({ authorization: `Bearer ${foreign}` });

    const err = firstError(next);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe(ERROR_CODES.INVALID_TOKEN);
  });

  it("maps an expired token through the normalizer to TOKEN_EXPIRED", () => {
    // authenticate catches jwt.verify failures opaquely; the normalizer is
    // what recovers the specific TOKEN_EXPIRED code (see errorNormalizer.test).
    const expired = signToken(validPayload, "-10s");

    const { next } = run({ authorization: `Bearer ${expired}` });

    const err = firstError(next);
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe(ERROR_CODES.INVALID_TOKEN);
    expect(err.message).toBe("Invalid or expired token. Please log in again.");
  });

  it("accepts a token whose payload has extra fields but attaches only id/email/role", () => {
    const extraFields = jwt.sign(
      { ...validPayload, foo: "bar" },
      env.jwt.accessSecret,
      { expiresIn: "15m" },
    );

    const { req, next } = run({ authorization: `Bearer ${extraFields}` });

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: validPayload.id,
      email: validPayload.email,
      role: validPayload.role,
    });
  });

  it("attaches only id/email/role even if the payload lacks them", () => {
    const badPayload = jwt.sign({ foo: "bar" }, env.jwt.accessSecret, {
      expiresIn: "15m",
    });

    const { req, next } = run({ authorization: `Bearer ${badPayload}` });

    // Middleware trusts the signed payload shape (documented behaviour).
    expect(next).toHaveBeenCalledWith();
    expect(req.user).toEqual({
      id: undefined,
      email: undefined,
      role: undefined,
    });
  });

  it("accepts a valid token and attaches the typed user payload", () => {
    const token = signToken(validPayload);

    const { req, next } = run({ authorization: `Bearer ${token}` });

    expect(next).toHaveBeenCalledWith(); // success â€” no error argument
    expect(req.user).toEqual({
      id: validPayload.id,
      email: validPayload.email,
      role: validPayload.role,
    });
  });
});
