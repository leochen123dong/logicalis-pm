/**
 * Template: OPPORTUNITY_WON
 *
 * Fired by OpportunitiesService when an opportunity moves to stage "won".
 * Audience: the opportunity owner + the assigned PM (after G1 fan-out).
 */
export interface OpportunityWonContext {
  ownerName: string;
  pmName?: string;
  customerName: string;
  opportunityName: string;
  amountText: string;          // pre-formatted e.g. "¥1,200,000.00"
  projectCode?: string;        // set when G1 fan-out has run
}

export function opportunityWonTemplate(ctx: OpportunityWonContext): {
  title: string;
  body: string;
} {
  const projectLine = ctx.projectCode
    ? `已自动创建项目 **${ctx.projectCode}**，`
    : '';
  return {
    title: `🎉 商机成交：${ctx.opportunityName}`,
    body:
      `**${ctx.ownerName}** 标记商机「${ctx.opportunityName}」成交 (客户：${ctx.customerName})。\n` +
      `合同金额 **${ctx.amountText}**。${projectLine}` +
      (ctx.pmName ? ` **${ctx.pmName}** 请尽快启动 G1 交接门。` : ''),
  };
}