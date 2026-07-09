import path from 'node:path';
import { test, expect, assertLoggedInAs } from '../fixtures/auth';
import { createApiClient, seedDemoData, ProjectSummary } from '../fixtures/api';

/**
 * Spec 04 — Carol (PM) drives the G1 checklist to completion. After all five
 * artifacts are uploaded AND approved, the milestone auto-closes and Phase L4
 * unlocks.
 *
 * Requires the project from spec 03 to exist; we either reuse or recreate it.
 */
test.describe('04 — PM: G1 handoff checklist', () => {
  let projectCode: string;
  let projectId: string;

  test.beforeEach(async () => {
    await seedDemoData();
    const api = await createApiClient();

    // Try to grab the most recent project in `initiating` state; otherwise
    // spin up a fresh one via the public won-opportunity endpoint.
    const projects = await api.get<ProjectSummary[]>('/projects?status=initiating');
    let project = projects[0];
    if (!project) {
      const won = await api.post<{ projectId: string; code: string }>(
        '/opportunities/_fixture/won-project',
        { name: 'ACME Network Refresh' },
      );
      project = await api.get<ProjectSummary>(`/projects/${won.projectId}`);
    }
    projectId = project.id;
    projectCode = project.code;
    await api.raw.dispose();
  });

  test('Carol receives the G1 ping and closes the gate', async ({ page, loginAs }) => {
    await loginAs('carol');
    await assertLoggedInAs(page, 'carol');

    // Dashboard shows the new project notification.
    await page.goto('/');
    const inbox = page.getByRole('region', { name: '通知' });
    await expect(inbox.getByText(`G1 交接 · ${projectCode}`)).toBeVisible();

    // Navigate into the project.
    await inbox.getByRole('link', { name: projectCode }).click();
    await expect(page.getByRole('heading', { name: projectCode })).toBeVisible();

    // G1 checklist tab is open by default.
    const checklist = page.getByRole('region', { name: 'G1 必交文档清单' });
    await expect(checklist).toBeVisible();
    await expect(checklist.getByRole('listitem')).toHaveCount(5);

    // Helper to upload a single artifact and approve it.
    const fixturesDir = path.resolve(__dirname, '..', 'fixtures-data');
    const uploadAndApprove = async (label: string, fileName: string) => {
      const item = checklist.getByRole('listitem', { name: new RegExp(label) });
      await item.getByRole('button', { name: '上传' }).click();

      const dialog = page.getByRole('dialog', { name: '上传文档' });
      await dialog.setInputFiles('input[type="file"]', path.join(fixturesDir, fileName));
      await dialog.getByRole('button', { name: '上传' }).click();
      await expect(dialog).toBeHidden();

      // Wait for ClamAV scan to flip status to "approved" then click approve.
      await expect(item.getByText('待审批')).toBeVisible({ timeout: 30_000 });
      await item.getByRole('button', { name: '审批' }).click();
      await expect(item.getByText('已审批')).toBeVisible({ timeout: 10_000 });
    };

    // Order matters for the artifact checklist rendering.
    await uploadAndApprove('任命书 \\(HT-JL-01-1\\)', 'appointment-letter.docx');
    await uploadAndApprove('人员联络单 \\(HT-JL-02-1\\)', 'staff-contact.docx');
    await uploadAndApprove('沟通纪要 \\(HT-JL-03-1\\)', 'meeting-minutes.docx');
    await uploadAndApprove('SOW', 'sow.docx');
    await uploadAndApprove('Contract', 'contract-signed.pdf');

    // Auto-close animation: G1 status flips to "completed" and L4 unlocks.
    const g1Banner = page.getByRole('status').filter({ hasText: 'G1 已完成' });
    await expect(g1Banner).toBeVisible({ timeout: 15_000 });

    // Switch to the phases view and verify L4 is now unlocked.
    await page.getByRole('tab', { name: '阶段' }).click();
    const phases = page.getByRole('region', { name: '项目阶段' });
    await expect(phases.getByTestId('phase-L4')).toHaveAttribute('data-status', 'unlocked');
    await expect(phases.getByTestId('phase-L1')).toHaveAttribute('data-status', 'completed');

    // Server confirmation.
    const api = await createApiClient();
    const detail = await api.get<{
      status: string;
      phases: Array<{ code: string; status: string }>;
      milestones: Array<{ code: string; status: string; approvedArtifactCount: number }>;
    }>(`/projects/${projectId}`);
    expect(detail.status).toBe('designing');
    const l4 = detail.phases.find((p) => p.code === 'L4');
    expect(l4?.status).toBe('unlocked');
    const g1 = detail.milestones.find((m) => m.code === 'G1');
    expect(g1?.status).toBe('completed');
    expect(g1?.approvedArtifactCount).toBe(5);
    await api.raw.dispose();
  });
});