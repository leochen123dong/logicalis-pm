import { test, expect, assertLoggedInAs } from '../fixtures/auth';
import { createApiClient, seedDemoData, OpportunitySummary } from '../fixtures/api';

/**
 * Spec 01 — Sales creates a new opportunity and moves it through qualification.
 *
 * Pre-conditions: demo tenant seeded via global-setup; Alice (sales) is the actor.
 * The opportunity created here is the seed for specs 02, 03, 04, and 99.
 */
test.describe('01 — Sales: opportunity creation & qualification', () => {
  test.beforeEach(async () => {
    await seedDemoData();
  });

  test('Alice creates ACME Network Refresh and qualifies it', async ({ page, loginAs }) => {
    await loginAs('alice');

    // Land on the opportunities kanban.
    await page.getByRole('link', { name: '商机' }).click();
    await expect(page.getByRole('heading', { name: '商机看板' })).toBeVisible();
    await assertLoggedInAs(page, 'alice');

    // Open the create dialog and fill the form.
    await page.getByRole('button', { name: '新建商机' }).click();
    const dialog = page.getByRole('dialog', { name: '新建商机' });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel('客户').click();
    await page.getByRole('option', { name: 'ACME Corp' }).click();

    await dialog.getByLabel('商机名称').fill('ACME Network Refresh');
    await dialog.getByLabel('预计金额').fill('1200000');
    await dialog.getByLabel('预计成交日期').fill('2026-09-30');
    await dialog.getByLabel('币种').click();
    await page.getByRole('option', { name: 'CNY' }).click();

    await dialog.getByRole('button', { name: '保存' }).click();
    await expect(dialog).toBeHidden();

    // The new card should appear in the "线索" column.
    const leadColumn = page.getByTestId('kanban-column-lead');
    await expect(leadColumn.getByText('ACME Network Refresh')).toBeVisible();
    await expect(leadColumn.getByText('¥1,200,000')).toBeVisible();

    // Verify via API as well — DB should reflect what we just submitted.
    const api = await createApiClient();
    const opps = await api.get<OpportunitySummary[]>('/opportunities');
    const ours = opps.find((o) => o.name === 'ACME Network Refresh');
    expect(ours).toMatchObject({ stage: 'lead', amount: 1_200_000 });

    // Open the card detail panel.
    await leadColumn.getByText('ACME Network Refresh').click();
    const detail = page.getByRole('region', { name: '商机详情' });
    await expect(detail).toBeVisible();
    await expect(detail.getByText('Alice Wang (销售)')).toBeVisible();

    // Move to 资格确认 via the stage menu (kanban drag-and-drop is unreliable in CI).
    await detail.getByRole('button', { name: '推进阶段' }).click();
    await page.getByRole('menuitem', { name: '资格确认' }).click();
    await expect(detail.getByText('当前阶段：资格确认')).toBeVisible();

    // Server-side confirmation.
    const refreshed = await api.get<OpportunitySummary>(`/opportunities/${ours!.id}`);
    expect(refreshed.stage).toBe('qualified');
    await api.raw.dispose();
  });

  test('kanban shows seed opportunities in their respective columns', async ({ page, loginAs }) => {
    await loginAs('alice');
    await page.getByRole('link', { name: '商机' }).click();

    // Seeded opportunities should be present — ensures demo data shape.
    await expect(page.getByTestId('kanban-column-qualified')).toContainText('Global Bank Core Switch');
    await expect(page.getByTestId('kanban-column-proposal')).toContainText('Retail WAN Upgrade');
  });
});