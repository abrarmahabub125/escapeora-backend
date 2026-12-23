import request from "supertest";
import { describe, expect, it } from "vitest";

import { app } from "../src/app.js";

/**
 * Standard response envelopes every endpoint must respect.
 * New developers: build responses with successResponse()/errorResponse()
 * so these shapes never drift.
 */
describe("response envelope contract", () => {
  it("success envelope: { success, message, ...data }", async () => {
    const res = await request(app).get("/");

    expect(res.body).toMatchObject({
      success: true,
      message: expect.any(String),
    });
  });

  it("error envelope: { success, status, message, code, requestId }", async () => {
    const res = await request(app).get("/missing-route");

    expect(res.body).toMatchObject({
      success: false,
      statusCode: 404,
      status: "fail",
      message: expect.any(String),
      code: expect.any(String),
      requestId: expect.any(String),
    });
  });

  it("error envelope never contains a stack trace", async () => {
    const res = await request(app).get("/missing-route");

    expect(JSON.stringify(res.body)).not.toContain("at ");
    expect(res.body.stack).toBeUndefined();
  });
});
