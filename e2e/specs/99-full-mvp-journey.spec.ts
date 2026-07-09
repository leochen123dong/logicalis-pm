import path from 'node:path';
import { test, expect } from '../fixtures/auth';
import {
  createApiClient,
  seedDemoData,
  hasProperty,
  OpportunitySummary,
  ProjectSummary,
  TicketSummary,
} from '../fixtures/api';

/**
 * Spec 99 — The single-test demo run that boards the entire MVP journey.
 * Useful for board demos and the weekly release smoke. Runs in a fresh
 * browser context per test invocation; uses the API to seed the customer
 * + ticket rather than going through the portal UI to keep the run focused
 * on the end-to-end business outcome.
 */
test.describe('99 — Full MVP journey', () => {
  test('opportunity → won → G1 → ticket → resolved', async ({ page, loginAs }) => {
    await seedDemoData();

    const api = await createApiClient();
    const finalAssertions: Record<string, unknown> = {};

    // -------------------------------------------------------------------
    // Step 1 — Alice creates the opportunity.
    // -------------------------------------------------------------------
    await loginAs('alice');
    await page.goto('/opportunities');
    await page.getByRole('button', { name: '新建商机' }).click();
    const newOppDialog = page.getByRole('dialog', { name: '新建商机' });
    await newOppDialog.getByLabel('客户').click();
    await page.getByRole('option', { name: 'ACME Corp' }).click();
    await newOppDialog.getByLabel('商机名称').fill('ACME Network Refresh');
    await newOppDialog.getByLabel('预计金额').fill('1200000');
    await newOppDialog.getByLabel('预计成交日期').fill('2026-09-30');
    await newOppDialog.getByRole('button', { name: '保存' }).click();
    await expect(newOppDialog).toBeHidden();

    // -------------------------------------------------------------------
    // Step 2 — Bob uploads survey + BoQ.
    // -------------------------------------------------------------------
    await loginAs('bob');
    const opps = await api.get<OpportunitySummary[]>('/opportunities');
    const acme = opps.find((o) => o.name === 'ACME Network Refresh')!;
    expect(acme).toBeDefined();

    await api.post(`/opportunities/${acme.id}/documents`, {
      type: 'site-survey',
      file: 'site-survey.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    await api.post(`/opportunities/${acme.id}/boq`, {
      items: [
        { name: 'Cisco C9300-48UXM', vendor: 'Cisco', qty: 4, unitCost: 86_000 },
        { name: 'FortiGate 600F', vendor: 'Fortinet', qty: 2, unitCost: 142_000 },
        { name: 'HPE Aruba CX 8325', vendor: 'HPE', qty: 6, unitCost: 54_500 },
        { name: '光模块 10G SR', vendor: 'Cisco', qty: 24, unitCost: 980 },
        { name: '实施服务（人天）', vendor: 'Logicalis', qty: 40, unitCost: 4_800 },
      ],
    });
    await api.post(`/opportunities/${acme.id}/submit`, { kind: 'bid' });

    // -------------------------------------------------------------------
    // Step 3 — Alice marks the opportunity as won → G1 fires.
    // -------------------------------------------------------------------
    await loginAs('alice');
    await page.goto(`/opportunities/${acme.id}`);
    await page.getByRole('button', { name: '推进到 won' }).click();
    const confirm = page.getByRole('dialog', { name: '确认推进到 Won' });
    await confirm.getByRole('button', { name: '确认' }).click();
    await expect(page.getByText('当前阶段：Won')).toBeVisible({ timeout: 30_000 });
    const projectLink = page.getByRole('link', { name: /PRJ-\d{4}-\d{3}/ });
    const projectCode = (await projectLink.textContent())!.trim();

    const oppAfter = await api.get<{ projectId: string }>(`/opportunities/${acme.id}`);
    expect(oppAfter.projectId).toBeTruthy();
    finalAssertions.opportunity = { id: acme.id, stage: 'won', code: projectCode };

    // -------------------------------------------------------------------
    // Step 4 — Carol closes G1 with all five artifacts.
    // -------------------------------------------------------------------
    await loginAs('carol');
    await page.goto(`/projects/${oppAfter.projectId}`);
    const checklist = page.getByRole('region', { name: 'G1 必交文档清单' });
    const fixturesDir = path.resolve(__dirname, '..', 'fixtures-data');

    const artifacts = [
      { label: /任命书/, file: 'appointment-letter.docx' },
      { label: /人员联络单/, file: 'staff-contact.docx' },
      { label: /沟通纪要/, file: 'meeting-minutes.docx' },
      { label: /SOW/, file: 'sow.docx' },
      { label: /Contract/, file: 'contract-signed.pdf' },
    ];
    for (const artifact of artifacts) {
      const item = checklist.getByRole('listitem', { name: artifact.label });
      await item.getByRole('button', { name: '上传' }).click();
      const dialog = page.getByRole('dialog', { name: '上传文档' });
      await dialog.setInputFiles('input[type="file"]', path.join(fixturesDir, artifact.file));
      await dialog.getByRole('button', { name: '上传' }).click();
      await expect(item.getByText('待审批')).toBeVisible({ timeout: 30_000 });
      await item.getByRole('button', { name: '审批' }).click();
      await expect(item.getByText('已审批')).toBeVisible({ timeout: 10_000 });
    }

    await expect(page.getByRole('status').filter({ hasText: 'G1 已完成' })).toBeVisible({
      timeout: 15_000,
    });

    const project = await api.get<ProjectSummary>(`/projects/${oppAfter.projectId}`);
    expect(project.status).toBe('designing');
    expect(project.phaseL4Unlocked).toBeTruthy();
    finalAssertions.project = { code: projectCode, status: project.status };

    // -------------------------------------------------------------------
    // Step 5 — Customer submits a P1 ticket via the portal.
    // -------------------------------------------------------------------
    // (Logging out clears the engineer session; portal uses a different origin.)
    await loginAs('customer', 'portal');
    await page.goto('/projects');
    await page.getByRole('link', { name: 'ACME Network Refresh' }).click();
    await page.getByRole('link', { name: '提交工单' }).click();
    const form = page.getByRole('form', { name: '提交工单' });
    await form.getByLabel('主题').fill('Switch A1 启动不了');
    await form.getByLabel('问题描述').fill('设备面板所有指示灯灭，无法进入 console');
    await form.getByLabel('严重等级').click();
    await page.getByRole('option', { name: 'P1 - 紧急' }).click();
    await form.getByLabel('相关资产').click();
    await page.getByRole('option', { name: /Cisco C9300/ }).click();
    await form.getByRole('button', { name: '提交' }).click();
    await expect(page.getByRole('status').filter({ hasText: '工单已提交' })).toBeVisible();

    const tickets = await api.get<TicketSummary[]>('/tickets?mine=1');
    const ticket = tickets.find((t) => t.subject === 'Switch A1 启动不了')!;
    expect(ticket.severity).toBe('P1');
    finalAssertions.ticket = { id: ticket.id, severity: 'P1', status: 'open' };

    // -------------------------------------------------------------------
    // Step 6 — Erin resolves the ticket.
    // -------------------------------------------------------------------
    await loginAs('erin');
    await page.goto(`/tickets/${ticket.id}`);
    const reply = page.getByRole('region', { name: '首次响应' });
    await reply.getByLabel('备注').fill('正在排查电源与控制台链路');
    await reply.getByRole('button', { name: '保存首次响应' }).click();
    await page.getByRole('button', { name: '开始处理' }).click();
    const resolve = page.getByRole('region', { name: '解决' });
    await resolve.getByLabel('解决方案').fill('更换备用电源模块');
    await resolve.getByRole('button', { name: '标记已解决' }).click();
    const closeDialog = page.getByRole('dialog', { name: '关闭工单' });
    await closeDialog.getByLabel('解决代码').click();
    await page.getByRole('option', { name: '硬件更换' }).click();
    await closeDialog.getByRole('button', { name: '关闭' }).click();
    await expect(page.getByText('状态：已关闭')).toBeVisible();

    // -------------------------------------------------------------------
    // Step 7 — Final state assertions.
    // -------------------------------------------------------------------
    const auditCount = await api.get<{ total: number }>('/audit-logs/count');
    expect(auditCount.total).toBeGreaterThanOrEqual(25);

    const docsCount = await api.get<{ total: number }>(
      `/projects/${oppAfter.projectId}/documents/count`,
    );
    expect(docsCount.total).toBeGreaterThanOrEqual(5);

    const notifications = await api.get<Array<{ channel: string }>>('/notifications/recent');
    expect(notifications.filter((n) => n.channel === 'feishu' || n.channel === 'sse').length)
      .toBeGreaterThanOrEqual(5);

    // RLS boundary: another tenant cannot read these resources.
    const rlsCtx = await createApiClient({ tenantId: 'tenant-attacker' });
    let blocked = false;
    try {
      await rlsCtx.get(`/projects/${oppAfter.projectId}`);
    } catch (err) {
      blocked = (err as Error).message.includes('404') || (err as Error).message.includes('403');
    }
    expect(blocked, 'cross-tenant access must be blocked').toBeTruthy();
    await rlsCtx.raw.dispose();

    finalAssertions.auditCount = auditCount.total;
    finalAssertions.documents = docsCount.total;
    finalAssertions.notifications = notifications.length;
    finalAssertions.rlsBoundaryRespected = blocked;

    test.info().annotations.push({
      type: 'finalState',
      description: JSON.stringify(finalAssertions),
    });
    await api.raw.dispose();
  });
});