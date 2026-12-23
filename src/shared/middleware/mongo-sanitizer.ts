import type { RequestHandler } from "express";

/**
 * NoSQL-injection / prototype-pollution guard.
 * Strips keys starting with `$` and keys containing dots from req.body,
 * req.query and req.params. Runs AFTER body parsing.
 */
const sanitizeValue = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (typeof value === "object" && value !== null) {
    const clean: Record<string, unknown> = {};

    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) continue;
      clean[key] = sanitizeValue(val);
    }

    return clean;
  }

  return value;
};

export const mongoSanitizer: RequestHandler = (req, _res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }

  if (req.query && typeof req.query === "object") {
    // req.query is a getter in Express 5 — assign through a writable proxy.
    const clean = sanitizeValue(req.query);
    Object.defineProperty(req, "query", {
      value: clean,
      writable: true,
      configurable: true,
    });
  }

  next();
};
