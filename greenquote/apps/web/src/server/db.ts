import mongoose from "mongoose";
import { config, ConfigError } from "./config";
import { AppError } from "./lib/errors";
import { logger } from "./lib/logger";

/**
 * Serverless-safe MongoDB connection.
 *
 * On Vercel every function instance re-uses one cached connection across invocations
 * (stored on globalThis so Next.js dev hot-reloads do not leak connections either).
 * On Render the same cache simply lives for the lifetime of the `next start` process.
 */
interface MongoCache {
  connection: Promise<typeof mongoose> | null;
  demoSeed: Promise<void> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var __greenquoteMongo: MongoCache | undefined;
}

const cache: MongoCache = (globalThis.__greenquoteMongo ??= { connection: null, demoSeed: null });

async function openConnection(): Promise<typeof mongoose> {
  const readyState = mongoose.connection.readyState; // 0 disconnected, 1 connected, 2 connecting, 3 disconnecting
  if (readyState === 1) return mongoose;
  if (readyState === 2 && cache.connection) return cache.connection;

  cache.connection = mongoose.connect(config.mongoUri, {
    bufferCommands: false,
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
    maxPoolSize: 10,
  });

  try {
    return await cache.connection;
  } catch (error) {
    cache.connection = null;
    logger.error({ err: error }, "MongoDB connection failed");
    throw new AppError(
      503,
      "DATABASE_UNAVAILABLE",
      "Database connection failed. Check that MONGODB_URI is correct and that MongoDB Atlas Network Access allows 0.0.0.0/0."
    );
  }
}

export async function connectDb(): Promise<typeof mongoose> {
  try {
    await openConnection();
  } catch (error) {
    if (error instanceof ConfigError) {
      throw new AppError(500, "SERVER_MISCONFIGURED", error.message);
    }
    throw error;
  }

  if (config.demoMode) {
    if (!cache.demoSeed) {
      cache.demoSeed = import("./scripts/demo-data")
        .then(({ ensureDemoData }) => ensureDemoData())
        .catch((error) => {
          cache.demoSeed = null; // retry on the next request
          logger.error({ err: error }, "Demo data bootstrap failed");
        });
    }
    await cache.demoSeed;
  }

  return mongoose;
}

/** Ping used by /health. Never throws. */
export async function databaseHealth(): Promise<{ status: "connected" | "error"; message?: string }> {
  try {
    await openConnection();
    await mongoose.connection.db?.admin().ping();
    return { status: "connected" };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unknown database error",
    };
  }
}

export const connectDatabase = connectDb;
