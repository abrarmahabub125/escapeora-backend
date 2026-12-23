import { describe, expect, it } from "vitest";

import { AppError } from "../src/shared/errors/app-error.js";
import { ValidationError } from "../src/shared/errors/validation-error.js";

describe("AppError", () => {
  it("defaults to 500 / error / operational code", () => {
    const err = new AppError("boom");

    expect(err.statusCode).toBe(500);
    expect(err.status).toBe("error");
    expect(err.isOperational).toBe(true);
    expect(err.code).toBe("INTERNAL_SERVER_ERROR");
    expect(err.name).toBe("AppError");
    expect(err).toBeInstanceOf(Error);
  });

  it("marks 4xx as 'fail' and keeps the provided code", () => {
    const err = new AppError("nope", { statusCode: 403, code: "FORBIDDEN" });

    expect(err.status).toBe("fail");
    expect(err.code).toBe("FORBIDDEN");
  });

  it("supports non-operational (programming) errors", () => {
    const err = new AppError("bug", { isOperational: false });

    expect(err.isOperational).toBe(false);
  });
});

describe("ValidationError", () => {
  it("is a 400 AppError carrying structured details", () => {
    const err = new ValidationError("Bad input", [
      { field: "email", message: "Invalid email", code: "invalid_string" },
    ]);

    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.name).toBe("ValidationError");
    expect(err.details).toHaveLength(1);
    expect(err.details?.[0]?.field).toBe("email");
  });

  it("defaults to empty details and a standard message", () => {
    const err = new ValidationError();

    expect(err.message).toBe("Validation failed");
    expect(err.details).toEqual([]);
  });
});
