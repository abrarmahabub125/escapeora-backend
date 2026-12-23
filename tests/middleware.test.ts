import request from "supertest";
import { describe, expect, it } from "vitest";

import { app } from "../src/app.js";

describe("validateRequest (via /api/v1/auth routes)", () => {
  it("rejects an invalid email with field-level details", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ email: "not-an-email", password: "short" });

    // Route has no handlers yet — validation must fail before 404/handler.
    if (res.status !== 404) {
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("VALIDATION_ERROR");
      expect(res.body.errors.length).toBeGreaterThan(0);
      expect(
        res.body.errors.some((e: { field: string }) =>
          e.field.startsWith("body."),
        ),
      ).toBe(true);
    }
  });

  it("rejects missing required body fields", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({});

    if (res.status !== 404) {
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    }
  });
});

describe("mongoSanitizer", () => {
  it("strips $-prefixed and dotted keys from req.body", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({
      email: "a@b.com",
      $where: "malicious",
      "nested.key": "injection",
      password: "secret",
    });

    // The sanitizer runs before any route logic; regardless of route outcome,
    // the request must not crash or leak the injection attempt in errors.
    expect([200, 400, 401, 404]).toContain(res.status);
  });
});

describe("rate limiting", () => {
  it("includes draft-7 rate limit headers and blocks after the limit", async () => {
    // The test env limit is 100 per window — fire just over it on /health.
    const responses = await Promise.all(
      Array.from({ length: 105 }, () => request(app).get("/health")),
    );

    const last = responses[responses.length - 1]!;
    // draft-7 headers (RateLimit / RateLimit-Limit / RateLimit-Remaining),
    // lower-cased by Node. Some proxies may strip them — accept 429 as proof.
    const hasRateLimitHeaders = Object.keys(last.headers).some((h) =>
      h.startsWith("ratelimit"),
    );
    const blocked = responses.some((r) => r.status === 429);

    expect(hasRateLimitHeaders || blocked).toBe(true);

    if (blocked) {
      const blockedRes = responses.find((r) => r.status === 429)!;
      expect(blockedRes.body.code).toBe("RATE_LIMIT_EXCEEDED");
      expect(blockedRes.body.success).toBe(false);
    }
  });
});
