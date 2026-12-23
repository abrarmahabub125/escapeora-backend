/** Generic typed API response contract. Every endpoint returns one of these shapes. */

import { Response } from "express";

export interface SuccessResponse<TData = unknown, TMeta = unknown> {
  success: true;
  statusCode: number;
  message: string;
  data?: TData;
  meta?: TMeta;
}

export interface ErrorResponse {
  success: false;
  statusCode: number;
  status: "fail" | "error";
  message: string;
  code?: string;
  errors?: ValidationIssueResponse[];
  requestId?: string;
}

export interface ValidationIssueResponse {
  field: string;
  message: string;
  code: string;
}

export interface ValidationErrorResponse extends ErrorResponse {
  status: "fail";
  message: string;
  errors: ValidationIssueResponse[];
  requestId?: string;
}

export interface ErrorResponseOptions {
  res: Response;
  statusCode: number;
  status: "fail" | "error";
  message: string;
  code?: string;
  errors?: ValidationErrorResponse["errors"];
  requestId?: string;
}
