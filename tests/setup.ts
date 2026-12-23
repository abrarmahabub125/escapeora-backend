import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach } from "vitest";

/**
 * Test bootstrap.
 *
 * IMPORTANT: env.config.ts parses process.env ONCE at import time.
 * Therefore the in-memory MongoDB must start and MONGODB_URI must be set
 * BEFORE the app's modules are imported — hence the dynamic imports below.
 * A static `import { connectDB } ...` would capture an already-parsed
 * (empty) config and the app would boot "without a database".
 */
process.env.NODE_ENV = "test";
process.env.JWT_ACCESS_SECRET = "test-access-secret-key-0123456789abcdef";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-key-0123456789abcdef";

const mongoServer: MongoMemoryServer = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongoServer.getUri("test-db");

const { connectDB, disconnectDB } =
  await import("../src/config/database.config.js");
const { mongoose } = await import("../src/shared/database/mongoose.js");

beforeAll(async () => {
  await connectDB();
});

beforeEach(async () => {
  const collections = await mongoose.connection.db?.collections();
  await Promise.all(collections?.map((c) => c.deleteMany({})) ?? []);
});

afterAll(async () => {
  await disconnectDB();
  await mongoServer.stop();
});
