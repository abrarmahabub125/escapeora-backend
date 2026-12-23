import type { Response } from "express";
import type { SuccessResponse } from "../types/response-types.js";

interface SuccessResponseOptions<TData, TMeta> {
  statusCode?: number;
  message?: string;
  data?: TData;
  meta?: TMeta;
}

/**
 * Centralized success response formatter.
 * Controllers use this instead of calling res.status(...).json(...) directly.
 */
export const successResponse = <TData = unknown, TMeta = unknown>(
  res: Response,
  {
    statusCode = 200,
    message = "Operation successful",
    data,
    meta,
  }: SuccessResponseOptions<TData, TMeta> = {},
): void => {
  const body: SuccessResponse<TData, TMeta> = {
    success: true,
    statusCode,
    message,
    ...(data !== undefined && { data }),
    ...(meta !== undefined && { meta }),
  };

  res.status(statusCode).json(body);
};

export const noContentResponse = (res: Response): void => {
  res.status(204).send();
};
