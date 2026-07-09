import { test, expect, assertLoggedInAs } from '../fixtures/auth';
import {
  createApiClient,
  seedDemoData,
  hasProperty,
  OpportunitySummary,
  ProjectSummary,
} from '../fixtures/api';

/**
 * Spec 03 — Alice marks the opportunity as won. The state machine should
 * spin up a project, seed L1–L7 phases, open the G1 milestone with 5 required
 * artifacts, and dispatch a Feishu notification to the PM pool.
 */
test.describe('03 — Sales: opportunity won → G1 handoff', () => {
  let opportunityId: string;

  test.beforeEach(async () => {
    await seedDemoData();
    const api = await createApiClient();
    const opps = await api.get<OpportunitySummary[]>('/opportunities');
    let target = opps.find(
      (o) => o.name === 'ACME Network Refresh' && o.stage !== 'won',
    );
    if (!target) {
      target = await api.post<OpportunitySummary>('/opportunities', {
        customerId: 'cust-acme',
        name: 'ACME Network Refresh',
        amount: 1_200_000,
        currency: 'CNY',
        stage: 'negotiation',
        expectedCloseAt: '2026-09-30',
      });
    }
    opportunityId = target.id;
    await api.raw.dispose();
  });

  test('marking the opportunity won spins up the G1 project shell', async ({ page, loginAs }) => {
    await loginAs('alice');
    await assertLoggedInAs(page, 'alice');

    await page.goto(`/opportunities/${opportunityId}`);
    await expect(page.getByRole('heading', { name: 'ACME Network Refresh' })).toBeVisible();

    // Mark as won via the primary CTA in the detail panel.
    await page.getByRole('button', { name: '推进到 won' }).click();

    // Confirmation dialog warns that this is irreversible.
    const confirm = page.getByRole('dialog', { name: '确认推进到 Won' });
    await expect(confirm).toBeVisible();
    await expect(confirm).toContainText('将自动创建项目并触发 G1 交接');
    await confirm.getByRole('button', { name: '确认' }).click();

    // Opportunity detail should now show "Won" + a project link.
    await expect(page.getByText('当前阶段：Won')).toBeVisible({ timeout: 30_000 });
    const projectLink = page.getByRole('link', { name: /PRJ-\d{4}-\d{3}/ });
    await expect(projectLink).toBeVisible();

    const projectCode = (await projectLink.textContent())!.trim();

    // Verify the side-effects via API.
    const api = await createApiClient();
    const oppAfter = await api.get<{ stage: string; projectId: string }>(
      `/opportunities/${opportunityId}`,
    );
    expect(oppAfter.stage).toBe('won');
    expect(oppAfter.projectId).toBeTruthy();

    const project = await api.get<{
      code: string;
      phases: Array<{ code: string; status: string }>;
      milestones: Array<{
        code: string;
        requiredArtifacts: string[];
        status: string;
      }>;
    }>(`/projects/${oppAfter.projectId}`);
    expect(project.code).toBe(projectCode);

    // Seven phases L1–L7 seeded.
    const phaseCodes = project.phases.map((p) => p.code).sort();
    expect(phaseCodes).toEqual(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7']);
    // Only L1–L3 should be unlocked at this point.
    expect(project.phases.filter((p) => p.status === 'unlocked').length).toBe(3);

    // G1 milestone with five required artifacts.
    const g1 = project.milestones.find((m) => m.code === 'G1');
    expect(g1).toBeDefined();
    expect(g1!.requiredArtifacts).toEqual([
      'HT-JL-01-1', // 任命书
      'HT-JL-02-1', // 人员联络单
      'HT-JL-03-1', // 沟通纪要
      'SOW',
      'CONTRACT',
    ]);
    expect(g1!.status).toBe('open');

    // Notification dispatched — Feishu OR SSE depending on the user's bindings.
    const notifications = await api.get<Array<{
      channel: 'feishu' | 'dingtalk' | 'sse' | 'email';
      targetUserId: string;
      payload: Record<string, unknown>;
    }>>('/notifications/recent');
    const g1Ping = notifications.find(
      (n) =>
        hasProperty(n.payload, 'milestoneCode') &&
        n.payload.milestoneCode === 'G1' &&
        n.payload.projectCode === projectCode,
    );
    expect(g1Ping, 'expected a G1 notification to be dispatched').toBeDefined();
    expect(['feishu', 'sse']).toContain(g1Ping!.channel);

    // Summary for the test report.
    test.info().annotations.push({
      type: 'project',
      description: JSON.stringify({ code: projectCode, ...project } satisfies ProjectSummary & object),
    });
    await api.raw.dispose();
  });
});