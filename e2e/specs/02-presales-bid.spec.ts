import { test, expect } from '../fixtures/auth';
import { createApiClient, seedDemoData, OpportunitySummary } from '../fixtures/api';

/**
 * Spec 02 — Bob (pre-sales) attaches site-survey docs and a BoQ, then submits
 * the bid package for approval. The opportunity targeted here is the one Alice
 * created in spec 01; if it's missing we re-create it via API to keep this
 * spec runnable in isolation.
 */
test.describe('02 — Pre-sales: site survey + BoQ submission', () => {
  let opportunityId: string;

  test.beforeEach(async () => {
    await seedDemoData();

    // Make sure the opportunity exists. Prefer an existing one from a prior
    // run; otherwise create it fresh.
    const api = await createApiClient();
    const opps = await api.get<OpportunitySummary[]>('/opportunities');
    let target = opps.find((o) => o.name === 'ACME Network Refresh');
    if (!target) {
      target = await api.post<OpportunitySummary>('/opportunities', {
        customerId: 'cust-acme',
        name: 'ACME Network Refresh',
        amount: 1_200_000,
        currency: 'CNY',
        stage: 'qualified',
        expectedCloseAt: '2026-09-30',
      });
    }
    opportunityId = target.id;
    await api.raw.dispose();
  });

  test('Bob uploads survey report and submits BoQ for approval', async ({ page, loginAs }) => {
    await loginAs('bob');

    // Open the opportunity Alice seeded.
    await page.goto(`/opportunities/${opportunityId}`);
    await expect(page.getByRole('heading', { name: 'ACME Network Refresh' })).toBeVisible();

    // Upload the site-survey report. The file fixture lives in test-fixtures/.
    await page.getByRole('button', { name: '上传文档' }).click();
    const uploadDialog = page.getByRole('dialog', { name: '上传文档' });
    await uploadDialog.getByLabel('文档类型').click();
    await page.getByRole('option', { name: '现场勘察报告' }).click();
    await uploadDialog.setInputFiles('input[type="file"]', {
      name: 'site-survey.docx',
      mimeType:
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from(
        'PK dummy docx body for survey report',
        'utf-8',
      ),
    });
    await uploadDialog.getByRole('button', { name: '上传' }).click();
    await expect(uploadDialog).toBeHidden();

    // Document should appear in the attached docs table.
    await expect(
      page.getByRole('row', { name: /现场勘察报告/ }).getByText('扫描中'),
    ).toBeVisible({ timeout: 15_000 });

    // Build the BoQ — five line items with mixed vendors.
    await page.getByRole('tab', { name: 'BoQ' }).click();
    const boqTable = page.getByRole('table', { name: 'BoQ 清单' });
    for (const item of [
      { name: 'Cisco C9300-48UXM', vendor: 'Cisco', qty: 4, unitCost: 86_000 },
      { name: 'FortiGate 600F', vendor: 'Fortinet', qty: 2, unitCost: 142_000 },
      { name: 'HPE Aruba CX 8325', vendor: 'HPE', qty: 6, unitCost: 54_500 },
      { name: '光模块 10G SR', vendor: 'Cisco', qty: 24, unitCost: 980 },
      { name: '实施服务（人天）', vendor: 'Logicalis', qty: 40, unitCost: 4_800 },
    ]) {
      await page.getByRole('button', { name: '新增 BoQ 行' }).click();
      const row = boqTable.getByRole('row', { name: /新 BoQ 行/ });
      await row.getByLabel('名称').fill(item.name);
      await row.getByLabel('供应商').click();
      await page.getByRole('option', { name: item.vendor }).click();
      await row.getByLabel('数量').fill(String(item.qty));
      await row.getByLabel('单价').fill(String(item.unitCost));
      await row.getByRole('button', { name: '保存行' }).click();
    }

    // Submit the bid for approval.
    await page.getByRole('button', { name: '提交审批' }).click();
    await expect(
      page.getByRole('status').filter({ hasText: '已提交审批' }),
    ).toBeVisible();

    // Server confirmation.
    const api = await createApiClient();
    const detail = await api.get<{
      boq: Array<unknown>;
      documents: Array<{ type: string }>;
      bidStatus: string;
    }>(`/opportunities/${opportunityId}`);
    expect(detail.boq.length).toBeGreaterThanOrEqual(5);
    expect(
      detail.documents.some((d) => d.type === 'site-survey'),
    ).toBeTruthy();
    expect(detail.bidStatus).toBe('pending_approval');
    await api.raw.dispose();
  });
});