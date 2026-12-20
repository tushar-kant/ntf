/**
 * NotifyBuff Typed Browser SDK Definitions
 * Copy into your TypeScript project (e.g. src/types/notifybuff.d.ts)
 */

export interface NotifyBuffConfig {
  projectId: string;
  apiBase?: string;
  swPath?: string;
}

export type NotifyBuffPermissionState = "default" | "granted" | "denied" | "unsupported";

export interface NotifyBuffSubscriptionResult {
  subscribed: boolean;
  permission: string;
  endpoint?: string;
  error?: string;
}

export type NotifyBuffWebhookEvent =
  | "subscription.created"
  | "subscription.unsubscribed"
  | "campaign.completed"
  | "campaign.failed";

export interface NotifyBuffWebhookPayload<T = Record<string, unknown>> {
  id: string;
  event: NotifyBuffWebhookEvent;
  projectId: string;
  createdAt: string;
  data: T;
}

export interface NotifyBuffClient {
  init(opts: NotifyBuffConfig): void;
  isSupported(): boolean;
  getPermission(): string;
  subscribe(): Promise<NotifyBuffSubscriptionResult>;
  unsubscribe(): Promise<{ unsubscribed: boolean }>;
  getStatus(): Promise<{
    supported: boolean;
    permission: string;
    subscribed: boolean;
  }>;
  setTags?: (
    tags: string[],
    attributes?: Record<string, string>
  ) => Promise<{ tags: string[] }>;
  trackEvent?: (eventName: string) => Promise<{ queuedCount: number }>;
  reportDiagnostic?: (errorCode: string, detail: string) => Promise<void>;
}

declare global {
  interface Window {
    NotifyBuff?: NotifyBuffClient;
  }
}

export {};
