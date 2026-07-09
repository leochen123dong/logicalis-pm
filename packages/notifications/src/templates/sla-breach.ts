/**
 * Template: SLA_BREACH
 *
 * Fired by the SLA monitor when a ticket has exceeded (or is about to
 * exceed) its response / resolution target. Two variants:
 *   - warning: <60s away from breach
 *   - breach: already past the SLA target
 */
export interface SlaBreachContext {
  ticketCode: string;
  ticketTitle: string;
  customerName: string;
  severity: 'P1' | 'P2' | 'P3' | 'P4';
  stage: 'first_response' | 'resolution';
  /** Minutes remaining (negative when already breached). */
  minutesRemaining: number;
  assigneeUserName?: string;
}

export function slaBreachTemplate(ctx: SlaBreachContext): {
  title: string;
  body: string;
} {
  const isWarning = ctx.minutesRemaining > 0;
  const titlePrefix = isWarning ? '⚠️ SLA 即将超时' : '🚨 SLA 已超时';
  const stageLabel = ctx.stage === 'first_response' ? '首次响应' : '解决';
  const timeDesc = isWarning
    ? `剩余 **${ctx.minutesRemaining}** 分钟`
    : `已超时 **${Math.abs(ctx.minutesRemaining)}** 分钟`;
  return {
    title: `${titlePrefix}：${ctx.ticketCode}`,
    body:
      `工单「${ctx.ticketTitle}」(${ctx.severity}，客户 **${ctx.customerName}**) ` +
      `${stageLabel}SLA ${timeDesc}。` +
      (ctx.assigneeUserName ? `\n当前负责人：**${ctx.assigneeUserName}**。` : '') +
      `\n请立即响应或升级。`,
  };
}