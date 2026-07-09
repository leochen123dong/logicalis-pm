/**
 * Notification (通知) — DTO schemas.
 *
 * Mirrors the shape produced by `@logicalis/notifications` and stored
 * in the `notifications` table for audit / history purposes.
 */

import { z } from 'zod';

export const NOTIFICATION_CHANNELS = ['sse', 'feishu', 'dingtalk', 'email'] as const;
export const NOTIFICATION_CHANNEL_ZOD = z.enum(NOTIFICATION_CHANNELS);
export type NotificationChannel = z.infer<typeof NOTIFICATION_CHANNEL_ZOD>;

export const NOTIFICATION_STATUSES = ['pending', 'sent', 'delivered', 'failed', 'read'] as const;
export const NOTIFICATION_STATUS_ZOD = z.enum(NOTIFICATION_STATUSES);
export type NotificationStatus = z.infer<typeof NOTIFICATION_STATUS_ZOD>;

export const NotificationEventType = z.enum([
  'OPPORTUNITY_WON',
  'OPPORTUNITY_LOST',
  'OPPORTUNITY_STAGE_CHANGED',
  'PROJECT_ASSIGNED',
  'PROJECT_STATUS_CHANGED',
  'PROJECT_HEALTH_CHANGED',
  'MILESTONE_DUE',
  'MILESTONE_COMPLETED',
  'GATE_SIGNATURE_REQUESTED',
  'GATE_SIGNED',
  'DOCUMENT_UPLOADED',
  'DOCUMENT_APPROVED',
  'DOCUMENT_REJECTED',
  'RISK_RAISED',
  'ISSUE_RAISED',
  'TICKET_CREATED',
  'TICKET_ASSIGNED',
  'TICKET_RESOLVED',
  'SLA_BREACH_WARNING',
  'SLA_BREACHED',
  'CSAT_RECEIVED',
]);
export type NotificationEventType = z.infer<typeof NotificationEventType>;

export const NotificationRecipient = z.object({
  feishuUserId: z.string().optional(),
  dingtalkUserId: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  sseSessionId: z.string().optional(),
});
export type NotificationRecipient = z.infer<typeof NotificationRecipient>;

export const NotificationCreateInput = z.object({
  userId: z.string().uuid(),
  eventType: NotificationEventType,
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(5000),
  data: z.record(z.unknown()).optional(),
  channels: z.array(NOTIFICATION_CHANNEL_ZOD).min(1),
  recipient: NotificationRecipient.optional(),
});
export type NotificationCreateInput = z.infer<typeof NotificationCreateInput>;

export const Notification = NotificationCreateInput.extend({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  status: NOTIFICATION_STATUS_ZOD,
  deliveredChannels: z.array(NOTIFICATION_CHANNEL_ZOD).default([]),
  failedChannels: z.array(NOTIFICATION_CHANNEL_ZOD).default([]),
  failureReasons: z.record(z.string()).optional(),
  readAt: z.coerce.date().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type Notification = z.infer<typeof Notification>;