import request from "supertest";
import { describe, expect, it } from "vitest";

import { app } from "../src/app.js";

describe("GET / (root)", () => {
  it("returns a success envelope with uptime", async () => {
    const res = await request(app).get("/");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.statusCode).toBe(200);
    expect(res.body.message).toBe("Server is running");
    expect(typeof res.body.uptime).toBe("number");
  });
});

describe("GET /health", () => {
  it("returns ok status with metadata", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      status: "ok",
      service: "api",
    });
    expect(res.body.timestamp).toBeTruthy();
    expect(typeof res.body.uptime).toBe("number");
  });
});

describe("Security headers (helmet)", () => {
  it("sets core hardening headers", async () => {
    const res = await request(app).get("/health");

    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBeTruthy();
  });
});

describe("Request ID middleware", () => {
  it("echoes a client-provided valid x-request-id", async () => {
    const res = await request(app)
      .get("/health")
      .set("x-request-id", "my-trace-id-123");

    expect(res.headers["x-request-id"]).toBe("my-trace-id-123");
  });

  it("rejects a malicious x-request-id and generates a safe one", async () => {
    const res = await request(app)
      .get("/health")
      .set("x-request-id", "<script>alert(1)</script>");

    // Sanitized ID is alphanumeric/dash/underscore only, max 64 chars.
    expect(res.headers["x-request-id"]).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
    expect(res.headers["x-request-id"]).not.toContain("<");
  });

  it("generates an ID when none is supplied", async () => {
    const res = await request(app).get("/health");

    expect(res.headers["x-request-id"]).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
  });
});

describe("404 handling", () => {
  it("routes unknown paths through the error pipeline", async () => {
    const res = await request(app).get("/definitely-not-a-route");

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("RESOURCE_NOT_FOUND");
    expect(res.body.message).toContain("/definitely-not-a-route");
    // requestId is attached by the error pipeline.
    expect(res.body.requestId).toBeTruthy();
  });
});

describe("Malformed JSON body", () => {
  it("returns 400 INVALID_REQUEST, never a 500", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .set("Content-Type", "application/json")
      .send('{"broken": ');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("INVALID_REQUEST");
    expect(res.body.message).toBe("Malformed JSON body");
  });
});
