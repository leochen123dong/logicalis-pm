/**
 * Feishu (飞书) webhook adapter.
 *
 * Sends an interactive card message to the configured FEISHU_WEBHOOK_URL.
 * The webhook may be either a plain group bot URL (sufficient for MVP)
 * or, in Phase 2, an app-level endpoint using tenant_access_token to
 * DM specific users.
 *
 * Reference: https://open.feishu.cn/document/uAjLw4CM/ukzMukzMukzM/feishu-cards/send-feishu-card
 */

import type { NotificationPayload, NotificationResult } from '../types.js';

interface FeishuCardResponse {
  StatusCode?: number;
  StatusMessage?: string;
  code?: number;
  msg?: string;
  data?: { message_id?: string };
}

export async function feishuAdapter(
  payload: NotificationPayload
): Promise<NotificationResult> {
  const start = Date.now();
  const url = process.env.FEISHU_WEBHOOK_URL;

  if (!url) {
    return {
      channel: 'feishu',
      success: false,
      error: 'FEISHU_WEBHOOK_URL is not set',
      durationMs: Date.now() - start,
    };
  }

  const body = {
    msg_type: 'interactive',
    card: {
      header: {
        title: {
          tag: 'plain_text',
          content: payload.title,
        },
        template: 'blue',
      },
      elements: [
        {
          tag: 'div',
          text: {
            tag: 'lark_md',
            content: payload.body,
          },
        },
        {
          tag: 'hr',
        },
        {
          tag: 'note',
          elements: [
            {
              tag: 'plain_text',
              content: `来自 Logicalis PM · 事件 ${payload.eventType}`,
            },
          ],
        },
      ],
    },
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const json = (await res.json().catch(() => ({}))) as FeishuCardResponse;
    const ok = res.ok && (json.StatusCode === undefined || json.StatusCode === 0) && (json.code === undefined || json.code === 0);

    return {
      channel: 'feishu',
      success: ok,
      messageId: json.data?.message_id,
      error: ok ? undefined : json.msg ?? json.StatusMessage ?? `HTTP ${res.status}`,
      durationMs: Date.now() - start,
    };
  } catch (e) {
    return {
      channel: 'feishu',
      success: false,
      error: e instanceof Error ? e.message : String(e),
      durationMs: Date.now() - start,
    };
  }
}