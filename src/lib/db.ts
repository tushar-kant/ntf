import mongoose from "mongoose";
import { getServerEnv, requireMongoUri } from "@/lib/env";
import { AppError, ErrorCodes } from "@/lib/errors";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __notifybuffMongoose: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.__notifybuffMongoose ?? {
  conn: null,
  promise: null,
};

globalThis.__notifybuffMongoose = cached;

/**
 * Connects to MongoDB Atlas using Mongoose with connection reuse across
 * Next.js hot reloads and serverless function invocations.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  let uri: string;
  try {
    uri = requireMongoUri();
  } catch {
    throw new AppError(
      ErrorCodes.DATABASE_UNAVAILABLE,
      "Database connection is not configured.",
      503
    );
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
      })
      .then((mongooseInstance) => mongooseInstance)
      .catch((error: unknown) => {
        cached.promise = null;
        throw error;
      });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch {
    cached.conn = null;
    cached.promise = null;
    throw new AppError(
      ErrorCodes.DATABASE_UNAVAILABLE,
      "Unable to connect to the database.",
      503
    );
  }
}

export interface DatabaseHealth {
  configured: boolean;
  connected: boolean;
  readyState: number;
}

/**
 * Returns non-sensitive MongoDB connection health status for diagnostics.
 */
export async function getDatabaseStatus(): Promise<DatabaseHealth> {
  const { MONGODB_URI } = getServerEnv();
  if (!MONGODB_URI) {
    return {
      configured: false,
      connected: false,
      readyState: mongoose.connection.readyState,
    };
  }

  try {
    await connectToDatabase();
    return {
      configured: true,
      connected: mongoose.connection.readyState === 1,
      readyState: mongoose.connection.readyState,
    };
  } catch {
    return {
      configured: true,
      connected: false,
      readyState: mongoose.connection.readyState,
    };
  }
}
