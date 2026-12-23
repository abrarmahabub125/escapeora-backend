import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    // Run files sequentially: they share a single in-memory MongoDB instance.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: {
      NODE_ENV: "test",
      // Deterministic secrets that satisfy the min-length rule (>= 32 chars).
      JWT_ACCESS_SECRET: "test-access-secret-key-0123456789abcdef",
      JWT_REFRESH_SECRET: "test-refresh-secret-key-0123456789abcdef",
      // MONGODB_URI is intentionally NOT set here: tests/setup.ts starts an
      // in-memory MongoDB and sets it BEFORE the app modules are imported.
    },
  },
});
