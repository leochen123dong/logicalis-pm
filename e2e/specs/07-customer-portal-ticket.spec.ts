import { test, expect } from '../fixtures/auth';
import { createApiClient, seedDemoData, TicketSummary } from '../fixtures/api';

/**
 * Spec 07 — Customer logs into the portal, sees their project, and submits a
 * P1 ticket. RLS is exercised implicitly — the customer must only see
 * projects where they are listed as a contact.
 */
test.describe('07 — Customer portal: ticket submission', () => {
  test.beforeEach(async () => {
    await seedDemoData();
  });

  test('Customer can see their project and submit a P1 ticket', async ({ page, loginAs }) => {
    await loginAs('customer', 'portal');

    // Portal home shows the customer's project portfolio.
    await page.goto('/projects');
    await expect(page.getByRole('heading', { name: '我的项目' })).toBeVisible();
    await expect(page.getByText('ACME Network Refresh')).toBeVisible();

    // The customer must NOT see other customers' projects.
    await expect(page.getByText('Global Bank Core Switch')).toHaveCount(0);

    // Drill into the project.
    await page.getByRole('link', { name: 'ACME Network Refresh' }).click();
    await expect(page.getByRole('heading', { name: 'ACME Network Refresh' })).toBeVisible();

    // Submit ticket.
    await page.getByRole('link', { name: '提交工单' }).click();
    const form = page.getByRole('form', { name: '提交工单' });
    await expect(form).toBeVisible();

    await form.getByLabel('主题').fill('Switch A1 启动不了');
    await form
      .getByLabel('问题描述')
      .fill('设备面板所有指示灯灭，无法进入 console，请紧急处理');
    await form.getByLabel('严重等级').click();
    await page.getByRole('option', { name: 'P1 - 紧急' }).click();
    await form.getByLabel('相关资产').click();
    await page.getByRole('option', { name: /Cisco C9300/ }).click();
    await form.getByRole('button', { name: '提交' }).click();

    // Confirmation banner + redirect to ticket list.
    await expect(page.getByRole('status').filter({ hasText: '工单已提交' })).toBeVisible();
    await expect(page).toHaveURL(/\/tickets/);

    // The new ticket should appear at the top of the customer's ticket list.
    const ticketRow = page.getByRole('row', { name: /Switch A1 启动不了/ });
    await expect(ticketRow).toBeVisible();
    await expect(ticketRow).toContainText('P1');
    await expect(ticketRow).toContainText('待响应');

    // Server-side confirmation: ticket created with the right severity,
    // routed to the Cisco after-sales group.
    const api = await createApiClient();
    const tickets = await api.get<TicketSummary[]>('/tickets?mine=1');
    const ours = tickets.find((t) => t.subject === 'Switch A1 启动不了');
    expect(ours).toMatchObject({ severity: 'P1', status: 'open' });
    const fullTicket = await api.get<{ assigneeGroup: string }>(`/tickets/${ours!.id}`);
    expect(fullTicket.assigneeGroup).toBe('after-sales:cisco');
    await api.raw.dispose();
  });
});