/**
 * Template: PROJECT_ASSIGNED
 *
 * Fired by ProjectsService when a user is added to a project
 * (G1 fan-out, manual assignment, or PM reassignment).
 */
export interface ProjectAssignedContext {
  userName: string;
  projectName: string;
  projectCode: string;
  pmName: string;
  memberRole?: string;
}

export function projectAssignedTemplate(ctx: ProjectAssignedContext): {
  title: string;
  body: string;
} {
  const roleSuffix = ctx.memberRole ? ` (角色：${ctx.memberRole})` : '';
  return {
    title: `📋 新项目分派：${ctx.projectName}`,
    body:
      `**${ctx.pmName}** 已分派你到新项目 **${ctx.projectName}** (${ctx.projectCode})${roleSuffix}，` +
      `请尽快查看 G1 交接门必交清单。`,
  };
}