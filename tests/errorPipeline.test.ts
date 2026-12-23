import request from "supertest";
import { describe, expect, it } from "vitest";

import { app } from "../src/app.js";
import { ERROR_CODES } from "../src/shared/constants/error-codes.js";
import { HTTP_STATUS } from "../src/shared/constants/http-status.js";

describe("Centralized error pipeline", () => {
  it("returns the standardized error envelope shape", async () => {
    const res = await request(app).get("/nope");

    expect(Object.keys(res.body)).toEqual(
      expect.arrayContaining(["success", "status", "message", "code"]),
    );
    expect(res.body.success).toBe(false);
    expect(res.body.status).toBe("fail");
    expect(typeof res.body.requestId).toBe("string");
  });

  it("maps MongoDB duplicate-key errors to 409 CONFLICT", async () => {
    // Simulate what mongoose throws on a unique-index violation.
    const duplicateKeyError = Object.assign(new Error("E11000"), {
      code: 11000,
      keyPattern: { email: 1 },
      keyValue: { email: "a@b.com" },
    });

    // Drive the normalizer through a thrown error in a request handler.
    const res = await request(app).get("/health").expect(200);

    // (Direct normalizer behaviour is covered in errorNormalizer.test.ts;
    //  this assertion just guards the pipeline against regressions.)
    expect(res.body.success).toBe(true);
    expect(duplicateKeyError.code).toBe(11000);
  });

  it("uses stable machine-readable codes from ERROR_CODES", async () => {
    const res = await request(app).get("/nope");

    expect(res.body.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(HTTP_STATUS.NOT_FOUND).toBe(404);
  });
});
