/**
 * Notification dispatcher — entry point.
 *
 *   import { dispatch, renderTemplate } from '@logicalis/notifications';
 *
 *   await dispatch({
 *     tenantId, userId,
 *     eventType: 'OPPORTUNITY_WON',
 *     title, body,
 *     channels: ['sse', 'feishu'],
 *     recipientContact: { feishuUserId, email },
 *   });
 *
 * The dispatcher:
 *   1. Fans the payload out to each requested channel concurrently.
 *   2. Catches per-channel exceptions and turns them into a structured
 *      `NotificationResult` (so one failing channel never aborts the
 *      others).
 *   3. Returns the full result list for the caller to persist to the
 *      `notifications` table.
 *
 * Higher-level convenience (template → dispatch) is exposed via
 * `dispatchFromTemplate()`.
 */

import { feishuAdapter } from './channels/feishu.js';
import { dingtalkAdapter } from './channels/dingtalk.js';
import { sseAdapter } from './channels/sse.js';
import { emailAdapter } from './channels/email.js';
import { defaultLogger, type Logger } from './logger.js';
import { renderTemplate, type TemplateContext } from './templates/index.js';
import type {
  Channel,
  NotificationPayload,
  NotificationResult,
} from './types.js';

export interface DispatchOptions {
  /** Override the default console logger (e.g. for tests or Pino). */
  logger?: Logger;
  /** Throw when ALL channels fail (default: false — return the results). */
  throwOnAllFailure?: boolean;
}

export async function dispatch(
  payload: NotificationPayload,
  options: DispatchOptions = {}
): Promise<NotificationResult[]> {
  const logger = (options.logger ?? defaultLogger).child({
    tenantId: payload.tenantId,
    userId: payload.userId,
    eventType: payload.eventType,
  });

  if (payload.channels.length === 0) {
    logger.warn('dispatch called with no channels — no-op');
    return [];
  }

  const settled = await Promise.allSettled(
    payload.channels.map((channel) => runChannel(channel, payload))
  );

  const results: NotificationResult[] = settled.map((res, idx) => {
    const channel = payload.channels[idx] as Channel;
    if (res.status === 'fulfilled') {
      return res.value;
    }
    return {
      channel,
      success: false,
      error: res.reason instanceof Error ? res.reason.message : String(res.reason),
    };
  });

  const failed = results.filter((r) => !r.success);
  const succeeded = results.filter((r) => r.success);
  if (failed.length > 0) {
    logger.warn('dispatch partial-failure', {
      succeeded: succeeded.length,
      failed: failed.length,
      errors: Object.fromEntries(failed.map((r) => [r.channel, r.error ?? 'unknown'])),
    });
  } else {
    logger.info('dispatch ok', { count: results.length });
  }

  if (options.throwOnAllFailure && succeeded.length === 0 && failed.length > 0) {
    const err = new Error('All notification channels failed');
    (err as Error & { results?: NotificationResult[] }).results = results;
    throw err;
  }

  return results;
}

/**
 * Render a typed template then dispatch the resulting notification.
 *
 *   await dispatchFromTemplate(
 *     { eventType: 'OPPORTUNITY_WON', ctx: { ... } },
 *     { tenantId, userId, channels: ['feishu'], recipientContact: { feishuUserId } },
 *     { logger },
 *   );
 */
export async function dispatchFromTemplate(
  template: TemplateContext,
  base: Omit<NotificationPayload, 'title' | 'body' | 'eventType'>,
  options: DispatchOptions = {}
): Promise<NotificationResult[]> {
  const rendered = renderTemplate(template);
  return dispatch(
    {
      ...base,
      eventType: template.eventType,
      title: rendered.title,
      body: rendered.body,
    },
    options
  );
}

async function runChannel(
  channel: Channel,
  payload: NotificationPayload
): Promise<NotificationResult> {
  switch (channel) {
    case 'sse':
      return sseAdapter(payload);
    case 'feishu':
      return feishuAdapter(payload);
    case 'dingtalk':
      return dingtalkAdapter(payload);
    case 'email':
      return emailAdapter(payload);
    default: {
      const exhaustive: never = channel;
      throw new Error(`Unsupported channel: ${String(exhaustive)}`);
    }
  }
}