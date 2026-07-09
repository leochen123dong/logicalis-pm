/**
 * Notification payload & result types.
 *
 * A `NotificationPayload` is built by the application layer (e.g. the
 * OpportunitiesService when an opportunity moves to "won") and handed
 * to `dispatch()`. The dispatcher fans the payload out to each channel
 * the caller asked for and returns a per-channel result.
 */

export type Channel = 'sse' | 'feishu' | 'dingtalk' | 'email';

export const ALL_CHANNELS: readonly Channel[] = ['sse', 'feishu', 'dingtalk', 'email'] as const;

/**
 * Recipient contact hints. Each channel adapter reads its own slot and
 * silently skips when the slot is empty (so callers can pass a single
 * `NotificationPayload` to multiple channels).
 */
export interface RecipientContact {
  feishuUserId?: string;
  dingtalkUserId?: string;
  email?: string;
  phone?: string;
  sseSessionId?: string;
}

export interface NotificationPayload {
  tenantId: string;
  userId: string;
  eventType: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channels: Channel[];
  recipientContact?: RecipientContact;
}

export interface NotificationResult {
  channel: Channel;
  success: boolean;
  messageId?: string;
  error?: string;
  /** Wall-clock duration of the channel attempt. */
  durationMs?: number;
}