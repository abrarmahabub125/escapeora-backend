import { HTTP_STATUS } from "../constants/http-status.js";

export const rateLimitResponse = (
  _req: unknown,
  res: { status: (code: number) => { json: (body: unknown) => void } },
): void => {
  res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
    success: false,
    statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
    status: "fail",
    message: "Too many requests from this IP. Please try again later.",
    code: "RATE_LIMIT_EXCEEDED",
  });
};
