import http from "node:http";

import { app } from "./app.js";
import { connectDB, disconnectDB } from "./config/database.config.js";
import { env } from "./config/env.config.js";

const server = http.createServer(app);
let isShuttingDown = false;

const SHUTDOWN_TIMEOUT_MS = 10_000;

/** Force-exit guard: graceful shutdown must never hang forever. */
const withTimeout = async (
  operation: Promise<void>,
  label: string,
): Promise<void> => {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`${label} timed out`)),
          SHUTDOWN_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

const closeHttpServer = (): Promise<void> =>
  new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });

/** Idempotent graceful shutdown: close HTTP server, then disconnect DB, then exit. */
const gracefulShutdown = async (
  signal: string,
  exitCode = 0,
): Promise<void> => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  try {
    await withTimeout(closeHttpServer(), "HTTP server close");
    await withTimeout(disconnectDB(), "Database disconnect");
    process.exit(exitCode);
  } catch (error) {
    console.error(`Graceful shutdown failed (${signal}):`, error);
    process.exit(1);
  }
};

/* ---------------------------- Process lifecycle ---------------------------- */

server.on("error", (error) => {
  console.error("HTTP server error:", error);
  process.exit(1);
});

process.on("SIGTERM", () => void gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => void gracefulShutdown("SIGINT"));

// Log the full error, then terminate - the process must not pretend to be healthy.
process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
  void gracefulShutdown("uncaughtException", 1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
  void gracefulShutdown("unhandledRejection", 1);
});

const startServer = async (): Promise<void> => {
  try {
    await connectDB();
    server.listen(env.port, () => {
      console.log(`Server is running on port: ${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

void startServer();
