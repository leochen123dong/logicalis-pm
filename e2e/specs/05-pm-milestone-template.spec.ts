import path from 'node:path';
import { test, expect, assertLoggedInAs } from '../fixtures/auth';
import { createApiClient, seedDemoData, ProjectSummary } from '../fixtures/api';

/**
 * Spec 05 — PM adds a milestone in the newly-unlocked L4 phase, attaches a
 * doc-template (HT-JL-04-2 = 深化设计系统图), uploads the rendered artifact,
 * and watches the ClamAV scan flip the document status.
 */
test.describe('05 — PM: milestone + template-driven artifact placeholders', () => {
  let projectId: string;
  let projectCode: string;

  test.beforeEach(async () => {
    await seedDemoData();
    const api = await createApiClient();
    const projects = await api.get<ProjectSummary[]>('/projects?status=designing');
    const project = projects[0];
    if (!project) throw new Error('No designing project available — run spec 04 first');
    projectId = project.id;
    projectCode = project.code;
    await api.raw.dispose();
  });

  test('PM creates a milestone, attaches template, uploads artifact', async ({ page, loginAs }) => {
    await loginAs('carol');
    await assertLoggedInAs(page, 'carol');

    await page.goto(`/projects/${projectId}`);
    await page.getByRole('tab', { name: '阶段' }).click();
    await page.getByTestId('phase-L4').getByRole('button', { name: '新增里程碑' }).click();

    const dialog = page.getByRole('dialog', { name: '新增里程碑' });
    await dialog.getByLabel('里程碑名称').fill('深化设计交付');
    await dialog.getByLabel('截止日期').fill('2026-08-30');
    await dialog.getByLabel('关联模板').click();
    await page.getByRole('option', { name: /HT-JL-04-2.*深化设计系统图/ }).click();
    await dialog.getByRole('button', { name: '创建' }).click();
    await expect(dialog).toBeHidden();

    // Auto-created placeholders should appear immediately.
    const milestone = page.getByRole('region', { name: '深化设计交付' });
    await expect(milestone.getByRole('listitem')).toHaveCount(3, { timeout: 10_000 });
    await expect(milestone.getByText('深化设计系统图 (HT-JL-04-2)')).toBeVisible();
    await expect(milestone.getByText('设备清单表')).toBeVisible();
    await expect(milestone.getByText('IP 地址规划')).toBeVisible();

    // Upload the rendered .docx for the first placeholder.
    const fixturesDir = path.resolve(__dirname, '..', 'fixtures-data');
    const firstItem = milestone.getByRole('listitem').first();
    await firstItem.getByRole('button', { name: '上传' }).click();
    const uploadDialog = page.getByRole('dialog', { name: '上传文档' });
    await uploadDialog.setInputFiles('input[type="file"]', path.join(fixturesDir, 'design.docx'));
    await uploadDialog.getByRole('button', { name: '上传' }).click();
    await expect(uploadDialog).toBeHidden();

    // ClamAV scan transition: 扫描中 → 已通过
    await expect(firstItem.getByText('扫描中')).toBeVisible({ timeout: 5_000 });
    await expect(firstItem.getByText('已通过')).toBeVisible({ timeout: 30_000 });
    await expect(firstItem.getByText('待审批')).toBeVisible();

    // Approve and confirm milestone progress counter incremented.
    await firstItem.getByRole('button', { name: '审批' }).click();
    await expect(firstItem.getByText('已审批')).toBeVisible({ timeout: 10_000 });
    await expect(milestone.getByText('已交付 1 / 3')).toBeVisible();

    // API confirmation.
    const api = await createApiClient();
    const detail = await api.get<{
      milestones: Array<{
        code: string;
        status: string;
        approvedArtifactCount: number;
        documents: Array<{ templateCode: string; scanStatus: string; status: string }>;
      }>;
    }>(`/projects/${projectId}`);
    const ms = detail.milestones.find((m) => m.code === '深化设计交付');
    expect(ms).toBeDefined();
    expect(ms!.approvedArtifactCount).toBeGreaterThanOrEqual(1);
    expect(ms!.documents[0].scanStatus).toBe('clean');
    expect(ms!.documents[0].status).toBe('approved');
    await api.raw.dispose();
  });
});