import { test, expect } from '@playwright/test';

test('market intel page renders', async ({ page }) => {
  await page.goto('/market-intel');
  await expect(page.getByText(/salary and trend intelligence/i)).toBeVisible();
});
