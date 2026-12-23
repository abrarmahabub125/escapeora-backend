import type { Request, RequestHandler } from "express";
import type { ZodTypeAny, z } from "zod";

import { ValidationError } from "../errors/validation-error.js";

interface RequestSchemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
  headers?: ZodTypeAny;
}

type RequestSchemasOutput<T extends RequestSchemas> = {
  [K in keyof T]: T[K] extends ZodTypeAny ? z.infer<T[K]> : never;
};

/**
 * Validates request parts (body/params/query/headers) against Zod schemas.
 * Parsed (and type-narrowed) values replace the originals on the request.
 * Validation errors flow into the centralized error pipeline â€” controllers
 * never handle ZodError themselves.
 */
export const validateRequest =
  <T extends RequestSchemas>(schemas: T): RequestHandler =>
  (req, _res, next) => {
    const collectedIssues = [];

    for (const part of ["body", "params", "query", "headers"] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = schema.safeParse(req[part]);
      if (!result.success) {
        collectedIssues.push(
          ...result.error.issues.map((issue) => ({
            field:
              [part, ...issue.path.map(String)].filter(Boolean).join(".") ||
              part,
            message: issue.message,
            code: issue.code,
          })),
        );
        continue;
      }

      // headers is read-only on the Express request object.
      if (part !== "headers") {
        (req as unknown as Record<string, unknown>)[part] = result.data;
      }
    }

    if (collectedIssues.length > 0) {
      next(new ValidationError("Validation failed", collectedIssues));
      return;
    }

    next(req as Request & RequestSchemasOutput<T>);
  };
