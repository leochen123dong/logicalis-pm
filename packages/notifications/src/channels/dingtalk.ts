/**
 * DingTalk (钉钉) webhook adapter.
 *
 * Sends a Markdown message to the configured DINGTALK_WEBHOOK_URL.
 *
 * Reference: https://open.dingtalk.com/document/orgapp/custom-robot-access
 */

import type { NotificationPayload, NotificationResult } from '../types.js';

interface DingtalkResponse {
  errcode: number;
  errmsg: string;
}

export async function dingtalkAdapter(
  payload: NotificationPayload
): Promise<NotificationResult> {
  const start = Date.now();
  const url = process.env.DINGTALK_WEBHOOK_URL;

  if (!url) {
    return {
      channel: 'dingtalk',
      success: false,
      error: 'DINGTALK_WEBHOOK_URL is not set',
      durationMs: Date.now() - start,
    };
  }

  const body = {
    msgtype: 'markdown',
    markdown: {
      title: payload.title,
      text: `### ${payload.title}\n\n${payload.body}\n\n> 来自 Logicalis PM · 事件 ${payload.eventType}`,
    },
    at: {
      atUserIds: payload.recipientContact?.dingtalkUserId
        ? [payload.recipientContact.dingtalkUserId]
        : [],
      isAtAll: false,
    },
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const json = (await res.json().catch(() => ({ errcode: -1, errmsg: 'invalid json' }))) as DingtalkResponse;
    const ok = res.ok && json.errcode === 0;

    return {
      channel: 'dingtalk',
      success: ok,
      error: ok ? undefined : json.errmsg ?? `HTTP ${res.status}`,
      durationMs: Date.now() - start,
    };
  } catch (e) {
    return {
      channel: 'dingtalk',
      success: false,
      error: e instanceof Error ? e.message : String(e),
      durationMs: Date.now() - start,
    };
  }
}