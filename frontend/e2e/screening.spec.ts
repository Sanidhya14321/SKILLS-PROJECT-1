import { test, expect } from '@playwright/test';

test('agents page accessible for screening flow', async ({ page }) => {
  await page.goto('/agents');
  await expect(page.getByText(/launch and supervise recruiter ai/i)).toBeVisible();
});
