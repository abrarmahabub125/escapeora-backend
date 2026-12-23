import cookieParser from "cookie-parser";
import express from "express";

import { corsMiddleware } from "./config/cors.config.js";
import { globalLimiter, helmetMiddleware } from "./config/security.config.js";
import { HTTP_STATUS } from "./shared/constants/http-status.js";
import { errorHandler } from "./shared/errors/error-handler.js";
import { notFoundHandler } from "./shared/errors/not-found-handler.js";
import { httpLogger } from "./shared/middleware/http-logger.js";
import { mongoSanitizer } from "./shared/middleware/mongo-sanitizer.js";
import { requestId } from "./shared/middleware/request-id.js";
import routes from "./routes/index.js";

/**
 * Application composition only - no database connection, no server startup,
 * no environment parsing, no business logic.
 */
export const app = express();

/* ------------------------------ Security first ----------------------------- */
app.disable("x-powered-by");
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(globalLimiter);

/* ------------------------- Request ID + body parsing ----------------------- */
app.use(requestId);
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());
app.set("query parser", "extended");

/* ------------------------------ Observability ------------------------------ */
app.use(httpLogger);

// Sanitize AFTER body parsing so req.body actually contains data at this point.
app.use(mongoSanitizer);

/* ---------------------------------- Routes --------------------------------- */
app.get("/", (_req, res) => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
    statusCode: HTTP_STATUS.OK,
    message: "Server is running",
    uptime: Number(process.uptime().toFixed(2)),
  });
});

app.get("/health", (_req, res) => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
    statusCode: HTTP_STATUS.OK,
    status: "ok",
    service: "api",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.use("/api/v1", routes);

/* --------------------- 404 + centralized error pipeline -------------------- */
app.use(notFoundHandler);
app.use(errorHandler);
