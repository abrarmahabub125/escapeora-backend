import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Wraps an async request handler so rejections flow into the centralized
 * error pipeline via next(error). Controllers never need try/catch.
 */
export const asyncHandler =
  (
    handler: (
      req: Request,
      res: Response,
      next: NextFunction,
    ) => Promise<unknown>,
  ): RequestHandler =>
  (req, res, next) => {
    void Promise.resolve(handler(req, res, next)).catch(next);
  };
