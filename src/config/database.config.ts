import { mongoose } from "../shared/database/mongoose.js";
import { env } from "./env.config.js";

// Connect with MongoDB database
export const connectDB = async (): Promise<void> => {
  if (!env.mongoUri) {
    if (env.nodeEnv === "production") {
      throw new Error("MONGODB_URI is required in production.");
    }
    console.warn("MongoDB URI is not configured. Starting without a database connection.");
    return;
  }
  await mongoose.connect(env.mongoUri);
  console.log("MongoDB connection established.");
};

// Disconnect from MongoDB database
export const disconnectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState === 0) {
    console.log("MongoDB is already disconnected.");
    return;
  }

  await mongoose.disconnect();
  console.log("MongoDB connection closed.");
};
