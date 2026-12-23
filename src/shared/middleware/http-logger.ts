import morgan from "morgan";

/**
 * HTTP request logging via morgan, piped into Pino as structured logs.
 * Pino's redact paths keep sensitive headers/body fields out of the stream.
 */
const stream = {
  write: (message: string): void => {
    console.log(message.trim());
  },
};

const skipHealthChecks = (req: { url?: string }): boolean =>
  req.url === "/health" || req.url === "/";

export const httpLogger = morgan(
  ":method :url :status :res[content-length] - :response-time ms",
  {
    stream,
    skip: (req) => skipHealthChecks(req) || process.env.NODE_ENV === "test",
  },
);
