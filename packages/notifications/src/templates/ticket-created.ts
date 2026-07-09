/**
 * Template: TICKET_CREATED
 *
 * Fired by TicketsService when a new ticket is created (via portal,
 * Feishu bot, or phone). Audience: the after-sales routing queue.
 */
export interface TicketCreatedContext {
  customerName: string;
  ticketCode: string;
  title: string;
  severity: 'P1' | 'P2' | 'P3' | 'P4';
  source: string;
  assetLabel?: string;       // e.g. "Cisco Nexus 9300 @ 上海数据中心"
  reportedByName?: string;
}

export function ticketCreatedTemplate(ctx: TicketCreatedContext): {
  title: string;
  body: string;
} {
  const severityEmoji = { P1: '🚨', P2: '⚠️', P3: '🟡', P4: '🟢' }[ctx.severity];
  return {
    title: `${severityEmoji} 新工单 [${ctx.severity}]：${ctx.title}`,
    body:
      `工单号 **${ctx.ticketCode}**，客户 **${ctx.customerName}**，来源 **${ctx.source}**。\n` +
      (ctx.assetLabel ? `涉及设备：${ctx.assetLabel}\n` : '') +
      (ctx.reportedByName ? `报修人：${ctx.reportedByName}\n` : '') +
      `\n请按 SLA 优先级响应：${ctx.severity}。`,
  };
}