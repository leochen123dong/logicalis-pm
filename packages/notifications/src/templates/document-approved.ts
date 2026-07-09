/**
 * Template: DOCUMENT_APPROVED
 *
 * Fired by DocumentsService when a document transitions to status
 * "approved". Audience: the document owner + the project PM (so they
 * can see G1 progress tick up).
 */
export interface DocumentApprovedContext {
  ownerName: string;
  pmName?: string;
  documentName: string;
  templateCode: string;
  projectName: string;
  projectCode: string;
  milestoneName?: string;
  approvedByUserName: string;
}

export function documentApprovedTemplate(ctx: DocumentApprovedContext): {
  title: string;
  body: string;
} {
  const milestoneSuffix = ctx.milestoneName ? `里程碑「${ctx.milestoneName}」` : '';
  return {
    title: `✅ 文档已审批：${ctx.documentName}`,
    body:
      `**${ctx.ownerName}**，项目 **${ctx.projectName}** (${ctx.projectCode}) 的文档「${ctx.documentName}」` +
      `(${ctx.templateCode}) 已被 **${ctx.approvedByUserName}** 审批通过。${milestoneSuffix} 进度 +1。` +
      (ctx.pmName ? `\n\n@${ctx.pmName}：请关注必交清单的完成情况。` : ''),
  };
}