import { expect, test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const TREASURER = 'Alex Rivera';

test.describe('Tin Costing E2E', () => {
  test('loads the tin lid centrepiece without console errors and switches lenses', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await openApp(page, '/', TREASURER);
    await expect(page.getByRole('img', { name: /Embossed biscuit tin lid/ })).toBeVisible();

    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Margin %/ }).click();
    await expect(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Margin %/ })).toBeChecked();

    expect(errors).toEqual([]);
  });

  test('AC4: lid arcs sum to 100% of price and agree with list view', async ({ page }) => {
    await openApp(page, '/', TREASURER);
    const activeLid = page.locator('[data-testid^="active-lid-"]').first();
    await expect(activeLid).toBeVisible();

    const testId = await activeLid.getAttribute('data-testid');
    const productId = testId!.replace('active-lid-', '');
    const arcSum = Number(await activeLid.getAttribute('data-arc-sum'));
    const lidCost = await activeLid.getAttribute('data-cost');
    const lidPrice = await activeLid.getAttribute('data-price');

    expect(arcSum).toBe(100);

    await page.getByRole('radio', { name: 'List' }).click();
    await expect(page.getByTestId(`tin-cost-${productId}`)).toHaveText(`£${lidCost}`);
    await expect(page.getByTestId(`tin-price-${productId}`)).toHaveText(`£${lidPrice}`);
  });

  test('AC3: supply price change over 10% requires a note and marks dependent tins stale', async ({ page }) => {
    await openApp(page, '/price-list', TREASURER);
    await page.getByLabel('Supply').selectOption({ label: 'Plain Flour (£1.60 / 1000g)' });
    await page.getByLabel('New pack price (£)').fill('2.00');
    await page.getByRole('button', { name: 'Update price' }).click();
    await expect(page.getByText(/Price changes over 10% require a note/)).toBeVisible();

    await page.getByLabel(/Change note/).fill('Mill grain surcharge');
    await page.getByRole('button', { name: 'Update price' }).click();
    await expect(page.getByText(/Marked \d+ tin\(s\) stale/)).toBeVisible();
  });

  test('AC5: sensitivity list ranks butter first for seeded shortbread tin', async ({ page }) => {
    await openApp(page, '/what-if', TREASURER);
    await page.getByLabel('Tin product').selectOption({ label: 'All-Butter Shortbread Tin' });
    await expect(page.getByTestId('sens-rank-1')).toContainText('Unsalted Butter');
  });

  test('supports ?nowebgl fallback cleanly', async ({ page }) => {
    await openApp(page, '/?nowebgl', TREASURER);
    await expect(page.getByRole('img', { name: /Embossed biscuit tin lid/ })).toBeVisible();
  });
});
