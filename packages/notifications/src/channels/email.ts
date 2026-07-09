/**
 * Email adapter — SMTP via nodemailer.
 *
 * The transporter is lazily constructed on first send so the package
 * doesn't open a connection at import time. When `SMTP_HOST` is not
 * set the adapter returns a structured failure (rather than throwing)
 * so dispatching continues for the other channels.
 */

import nodemailer, { type Transporter } from 'nodemailer';
import type { NotificationPayload, NotificationResult } from '../types.js';

let _transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (_transporter) return _transporter;
  const host = process.env.SMTP_HOST;
  if (!host) {
    throw new Error('SMTP_HOST is not set — email adapter cannot send');
  }
  _transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 1025),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS ?? '',
        }
      : undefined,
  });
  return _transporter;
}

/** Test-only hook to inject a pre-built transporter. */
export function __setTransporterForTest(t: Transporter | null): void {
  _transporter = t;
}

export async function emailAdapter(
  payload: NotificationPayload
): Promise<NotificationResult> {
  const start = Date.now();
  const to = payload.recipientContact?.email;

  if (!to) {
    return {
      channel: 'email',
      success: false,
      error: 'recipientContact.email is not set',
      durationMs: Date.now() - start,
    };
  }

  try {
    const transporter = getTransporter();
    const from = process.env.SMTP_FROM ?? 'noreply@logicalis.local';
    const info = await transporter.sendMail({
      from,
      to,
      subject: payload.title,
      text: payload.body,
      html: renderHtml(payload),
    });
    return {
      channel: 'email',
      success: true,
      messageId: info.messageId,
      durationMs: Date.now() - start,
    };
  } catch (e) {
    return {
      channel: 'email',
      success: false,
      error: e instanceof Error ? e.message : String(e),
      durationMs: Date.now() - start,
    };
  }
}

function renderHtml(payload: NotificationPayload): string {
  const escapedTitle = escapeHtml(payload.title);
  const escapedBody = escapeHtml(payload.body).replace(/\n/g, '<br>');
  return `<!doctype html>
<html>
  <body style="font-family: -apple-system, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif; color: #1F1F1F;">
    <h2 style="color: #0050B3;">${escapedTitle}</h2>
    <p>${escapedBody}</p>
    <hr style="border: none; border-top: 1px solid #E8E8E8; margin: 24px 0;" />
    <p style="color: #8C8C8C; font-size: 12px;">
      来自 Logicalis PM · 事件 ${escapeHtml(payload.eventType)}
    </p>
  </body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}