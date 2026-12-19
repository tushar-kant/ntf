import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  MONGODB_URI: z.string().optional(),
  AUTH_SECRET: z.string().optional(),
  AUTH_URL: z.string().url().optional(),
  VAPID_SUBJECT: z.string().optional(),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  DATA_ENCRYPTION_KEY: z.string().optional(),
  WORKER_SECRET: z.string().optional(),
  PAYMENT_URL: z.string().url().optional(),
  PAYMENT_API_SCT: z.string().optional(),
  PAYMENT_WEBHOOK_SECRET: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Parses and returns validated server environment variables without throwing
 * on optional credentials during build time.
 */
export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse({
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    MONGODB_URI: process.env.MONGODB_URI || undefined,
    AUTH_SECRET: process.env.AUTH_SECRET || undefined,
    AUTH_URL: process.env.AUTH_URL || undefined,
    VAPID_SUBJECT: process.env.VAPID_SUBJECT || undefined,
    VAPID_PUBLIC_KEY: process.env.VAPID_PUBLIC_KEY || undefined,
    VAPID_PRIVATE_KEY: process.env.VAPID_PRIVATE_KEY || undefined,
    DATA_ENCRYPTION_KEY: process.env.DATA_ENCRYPTION_KEY || undefined,
    WORKER_SECRET: process.env.WORKER_SECRET || undefined,
    PAYMENT_URL: process.env.PAYMENT_URL || undefined,
    PAYMENT_API_SCT: process.env.PAYMENT_API_SCT || undefined,
    PAYMENT_WEBHOOK_SECRET: process.env.PAYMENT_WEBHOOK_SECRET || undefined,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || undefined,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || undefined,
    SENTRY_DSN: process.env.SENTRY_DSN || undefined,
  });
}

/**
 * Returns the configured MongoDB URI or throws if it is missing.
 */
export function requireMongoUri(): string {
  const uri = getServerEnv().MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not configured.");
  }
  return uri;
}
