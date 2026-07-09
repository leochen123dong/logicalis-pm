import { test, expect, assertLoggedInAs } from '../fixtures/auth';
import { createApiClient, seedDemoData, TicketSummary } from '../fixtures/api';

/**
 * Spec 08 — Erin (after-sales) picks up the P1 ticket from spec 07,
 * acknowledges, adds a response, marks in_progress, then resolves.
 */
test.describe('08 — After-sales: ticket resolution', () => {
  let ticketId: string;

  test.beforeEach(async () => {
    await seedDemoData();
    const api = await createApiClient();

    // Reuse an existing open P1 ticket if one exists, otherwise create it
    // via the customer-side endpoint so this spec is runnable in isolation.
    const open = await api.get<TicketSummary[]>('/tickets?status=open&severity=P1');
    let ticket = open.find((t) => t.subject.includes('Switch A1'));
    if (!ticket) {
      ticket = await api.post<TicketSummary>('/tickets', {
        subject: 'Switch A1 启动不了',
        description: '设备面板所有指示灯灭，无法进入 console',
        severity: 'P1',
        assetId: 'asset-c9300-a1',
        customerId: 'cust-acme',
      });
    }
    ticketId = ticket.id;
    await api.raw.dispose();
  });

  test('Erin acknowledges, responds, and closes the ticket', async ({ page, loginAs }) => {
    await loginAs('erin');
    await assertLoggedInAs(page, 'erin');

    // Dashboard ping.
    await page.goto('/');
    await expect(page.getByRole('region', { name: '通知' }).getByText(/新工单.*P1/)).toBeVisible();

    // Open the ticket.
    await page.goto(`/tickets/${ticketId}`);
    await expect(page.getByRole('heading', { name: 'Switch A1 启动不了' })).toBeVisible();

    // Ticket metadata visible to the engineer.
    const meta = page.getByRole('region', { name: '工单元数据' });
    await expect(meta).toContainText('P1');
    await expect(meta).toContainText('ACME Corp');
    await expect(meta.getByRole('link', { name: /Cisco C9300/ })).toBeVisible();

    // First response.
    const reply = page.getByRole('region', { name: '首次响应' });
    await reply.getByLabel('备注').fill('正在排查电源与控制台链路');
    await reply.getByRole('button', { name: '保存首次响应' }).click();
    await expect(reply.getByText('已记录首次响应')).toBeVisible();

    // Mark in progress.
    await page.getByRole('button', { name: '开始处理' }).click();
    await expect(page.getByText('状态：处理中')).toBeVisible();

    // Resolution note.
    const resolve = page.getByRole('region', { name: '解决' });
    await resolve.getByLabel('解决方案').fill('更换备用电源模块并升级固件到 17.09.04a');
    await resolve.getByRole('button', { name: '标记已解决' }).click();

    // Closing dialog asks for resolution code (mandatory).
    const closeDialog = page.getByRole('dialog', { name: '关闭工单' });
    await expect(closeDialog).toBeVisible();
    await closeDialog.getByLabel('解决代码').click();
    await page.getByRole('option', { name: '硬件更换' }).click();
    await closeDialog.getByRole('button', { name: '关闭' }).click();
    await expect(closeDialog).toBeHidden();

    // Customer should have been notified via SSE + email.
    await expect(page.getByText('状态：已关闭')).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: '已通知客户' })).toBeVisible();

    // Server confirmation: full event trail captured.
    const api = await createApiClient();
    const detail = await api.get<{
      status: string;
      events: Array<{ type: string; actor: string; at: string }>;
      notifications: Array<{ channel: string; targetUserId: string }>;
    }>(`/tickets/${ticketId}`);
    expect(detail.status).toBe('closed');
    const eventTypes = detail.events.map((e) => e.type);
    expect(eventTypes).toEqual(
      expect.arrayContaining([
        'first_response',
        'in_progress',
        'resolved',
        'closed',
      ]),
    );
    expect(detail.notifications.some((n) => n.channel === 'email')).toBeTruthy();
    expect(detail.notifications.some((n) => n.channel === 'sse')).toBeTruthy();
    await api.raw.dispose();
  });
});