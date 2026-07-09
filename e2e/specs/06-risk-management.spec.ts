import { test, expect, assertLoggedInAs } from '../fixtures/auth';
import { createApiClient, seedDemoData, ProjectSummary } from '../fixtures/api';

/**
 * Spec 06 — Carol maintains the project risk register. Risks should be
 * sortable by impact (impact × probability score) and mitigation status
 * updates should be reflected server-side.
 */
test.describe('06 — PM: risk register', () => {
  let projectId: string;

  test.beforeEach(async () => {
    await seedDemoData();
    const api = await createApiClient();
    const projects = await api.get<ProjectSummary[]>('/projects?limit=1');
    if (!projects[0]) throw new Error('Seed data missing a project');
    projectId = projects[0].id;
    await api.raw.dispose();
  });

  test('Carol adds, sorts, and mitigates risks', async ({ page, loginAs }) => {
    await loginAs('carol');
    await assertLoggedInAs(page, 'carol');

    await page.goto(`/projects/${projectId}`);
    await page.getByRole('tab', { name: '风险' }).click();

    const register = page.getByRole('region', { name: '风险登记册' });
    await expect(register).toBeVisible();

    // Risk 1: 客户审批延迟
    await register.getByRole('button', { name: '新增风险' }).click();
    let dialog = page.getByRole('dialog', { name: '新增风险' });
    await dialog.getByLabel('风险描述').fill('客户审批延迟');
    await dialog.getByLabel('影响等级').fill('4');
    await dialog.getByLabel('概率等级').fill('3');
    await dialog.getByLabel('类别').click();
    await page.getByRole('option', { name: '外部依赖' }).click();
    await dialog.getByLabel('缓解计划').fill('提前 1 周预审文档');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog).toBeHidden();

    // Risk 2: 设备到货延迟 (higher impact)
    await register.getByRole('button', { name: '新增风险' }).click();
    dialog = page.getByRole('dialog', { name: '新增风险' });
    await dialog.getByLabel('风险描述').fill('设备到货延迟');
    await dialog.getByLabel('影响等级').fill('5');
    await dialog.getByLabel('概率等级').fill('2');
    await dialog.getByLabel('类别').click();
    await page.getByRole('option', { name: '供应链' }).click();
    await dialog.getByLabel('缓解计划').fill('预留 2 周缓冲 + 备选供应商');
    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog).toBeHidden();

    // Risks should appear sorted by impact score descending
    // (5×2=10 then 4×3=12 — actually probability-weighted, so risk 1 should be first).
    const rows = register.getByRole('row').filter({ hasText: /客户审批延迟|设备到货延迟/ });
    await expect(rows.first()).toContainText('客户审批延迟');
    await expect(rows.last()).toContainText('设备到货延迟');

    // Update mitigation plan on risk 2.
    const risk2 = rows.last();
    await risk2.getByRole('button', { name: '编辑' }).click();
    const editDialog = page.getByRole('dialog', { name: '编辑风险' });
    await editDialog.getByLabel('缓解计划').fill('已与备选供应商签订框架协议');
    await editDialog.getByRole('button', { name: '保存' }).click();
    await expect(editDialog).toBeHidden();

    // Mark risk 2 as mitigated.
    await risk2.getByRole('button', { name: '标记已缓解' }).click();
    await expect(risk2.getByText('已缓解')).toBeVisible();

    // Server-side confirmation.
    const api = await createApiClient();
    const project = await api.get<{
      risks: Array<{
        description: string;
        impact: number;
        probability: number;
        score: number;
        mitigation: string;
        status: 'open' | 'mitigated' | 'closed';
      }>;
    }>(`/projects/${projectId}`);
    expect(project.risks.length).toBeGreaterThanOrEqual(2);
    const sorted = [...project.risks].sort((a, b) => b.score - a.score);
    expect(sorted[0].description).toBe('客户审批延迟');
    const delay = project.risks.find((r) => r.description === '设备到货延迟');
    expect(delay?.status).toBe('mitigated');
    expect(delay?.mitigation).toContain('备选供应商');
    await api.raw.dispose();
  });
});