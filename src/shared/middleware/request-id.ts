import type { RequestHandler } from "express";
import { randomBytes, randomUUID } from "node:crypto";

const REQUEST_ID_HEADER = "x-request-id";
const MAX_INCOMING_ID_LENGTH = 64;

/**
 * Attaches a unique, safe request ID to every request.
 * A client-supplied x-request-id is only honoured when it is a reasonable
 * identifier (alphanumeric, dash, underscore, <= 64 chars); otherwise a
 * secure ID is generated. The ID is echoed back and used in logs + errors.
 */
export const requestId: RequestHandler = (req, res, next) => {
  const incoming = req.headers[REQUEST_ID_HEADER];

  const sanitized =
    typeof incoming === "string" &&
    incoming.length > 0 &&
    incoming.length <= MAX_INCOMING_ID_LENGTH &&
    /^[A-Za-z0-9_-]+$/.test(incoming)
      ? incoming
      : process.env.NODE_ENV === "test"
        ? randomUUID()
        : randomBytes(16).toString("hex");

  req.requestId = sanitized;
  res.setHeader(REQUEST_ID_HEADER, sanitized);

  next();
};
