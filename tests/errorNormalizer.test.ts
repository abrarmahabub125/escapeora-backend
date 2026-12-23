import { describe, expect, it } from "vitest";
import { z } from "zod";

import { ERROR_CODES } from "../src/shared/constants/error-codes.js";
import { AppError } from "../src/shared/errors/app-error.js";
import { errorNormalizer } from "../src/shared/errors/error-mapper.js";
import { ValidationError } from "../src/shared/errors/validation-error.js";

describe("errorNormalizer", () => {
  it("passes AppError through untouched", () => {
    const original = new AppError("Custom failure", {
      statusCode: 418,
      code: ERROR_CODES.INVALID_REQUEST,
    });

    const result = errorNormalizer(original);

    expect(result).toBe(original);
    expect(result.statusCode).toBe(418);
    expect(result.isOperational).toBe(true);
  });

  it("converts a ZodError into a 400 ValidationError with field details", () => {
    const schema = z.object({ email: z.email(), age: z.number().min(18) });
    const zodResult = schema.safeParse({ email: "not-an-email", age: 5 });
    expect(zodResult.success).toBe(false);

    const result = errorNormalizer(zodResult.error!);

    expect(result).toBeInstanceOf(ValidationError);
    expect(result.statusCode).toBe(400);
    expect(result.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(result.details).toHaveLength(2);
    expect(result.details?.map((d) => d.field).sort()).toEqual([
      "age",
      "email",
    ]);
  });

  it("converts a MongoDB duplicate-key error into 409 CONFLICT", () => {
    const err = Object.assign(new Error("E11000 duplicate key"), {
      code: 11000,
      keyPattern: { email: 1 },
      keyValue: { email: "a@b.com" },
    });

    const result = errorNormalizer(err);

    expect(result.statusCode).toBe(409);
    expect(result.code).toBe(ERROR_CODES.DUPLICATE_RESOURCE);
    expect(result.message).toContain("email");
  });

  it("converts a Mongoose ValidationError into structured 400 details", () => {
    // Duck-typed: matches the shape errorNormalizer's type guard checks.
    const err = Object.assign(new Error("Validation failed"), {
      name: "ValidationError",
      errors: {
        name: { path: "name", message: "Name is required" },
      },
    });

    const result = errorNormalizer(err);

    expect(result.statusCode).toBe(400);
    expect(result.details?.[0]?.field).toBe("name");
    expect(result.details?.[0]?.message).toBe("Name is required");
  });

  it("converts a CastError into 400 INVALID_OBJECT_ID", () => {
    // Duck-typed: matches the shape errorNormalizer's type guard checks.
    const err = Object.assign(new Error("Cast to ObjectId failed"), {
      name: "CastError",
      path: "_id",
      value: "not-an-id",
    });

    const result = errorNormalizer(err);

    expect(result.statusCode).toBe(400);
    expect(result.code).toBe(ERROR_CODES.INVALID_OBJECT_ID);
    expect(result.message).toContain("_id");
  });

  it("converts JWT errors into 401 with TOKEN_EXPIRED / INVALID_TOKEN", () => {
    const expired = Object.assign(new Error("jwt expired"), {
      name: "TokenExpiredError",
    });
    const invalid = Object.assign(new Error("jwt malformed"), {
      name: "JsonWebTokenError",
    });

    const expiredResult = errorNormalizer(expired);
    expect(expiredResult.statusCode).toBe(401);
    expect(expiredResult.code).toBe(ERROR_CODES.TOKEN_EXPIRED);

    const invalidResult = errorNormalizer(invalid);
    expect(invalidResult.statusCode).toBe(401);
    expect(invalidResult.code).toBe(ERROR_CODES.INVALID_TOKEN);
  });

  it("converts a body-parser syntax error into 400 INVALID_REQUEST", () => {
    const err = Object.assign(new SyntaxError("Unexpected token"), {
      type: "entity.parse.failed",
    });

    const result = errorNormalizer(err);

    expect(result.statusCode).toBe(400);
    expect(result.code).toBe(ERROR_CODES.INVALID_REQUEST);
    expect(result.message).toBe("Malformed JSON body");
  });

  it("masks unknown errors as non-operational 500", () => {
    const result = errorNormalizer(new Error("something exploded internally"));

    expect(result.statusCode).toBe(500);
    expect(result.isOperational).toBe(false);
    expect(result.message).toBe("Internal server error");
  });
});
