import { test, expect } from '@playwright/test';

test('auth flow smoke', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByText('Log in')).toBeVisible();
});
