/**
 * Template: MILESTONE_DUE
 *
 * Fired by a scheduled job (BullMQ) N days before a milestone's
 * planned date. Two variants: due-soon (T-3 days) and overdue.
 */
export interface MilestoneDueContext {
  userName: string;
  milestoneName: string;
  projectName: string;
  projectCode: string;
  plannedDate: string;       // ISO date
  daysUntilDue: number;      // negative when overdue
  requiredArtifactCount: number;
  completedArtifactCount: number;
}

export function milestoneDueTemplate(ctx: MilestoneDueContext): {
  title: string;
  body: string;
} {
  const isOverdue = ctx.daysUntilDue < 0;
  const titlePrefix = isOverdue ? '⏰ 里程碑逾期' : '🔔 里程碑即将到期';
  const whenLine = isOverdue
    ? `已逾期 **${Math.abs(ctx.daysUntilDue)}** 天 (计划日期 ${ctx.plannedDate})`
    : `将在 **${ctx.daysUntilDue}** 天后到期 (${ctx.plannedDate})`;
  const remaining = ctx.requiredArtifactCount - ctx.completedArtifactCount;
  return {
    title: `${titlePrefix}：${ctx.milestoneName}`,
    body:
      `**${ctx.userName}**，项目 **${ctx.projectName}** (${ctx.projectCode}) 的里程碑「${ctx.milestoneName}」${whenLine}。\n` +
      `当前完成 **${ctx.completedArtifactCount}/${ctx.requiredArtifactCount}** 份必交文档` +
      (remaining > 0 ? `，还差 **${remaining}** 份。` : '，已全部就绪。'),
  };
}