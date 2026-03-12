import { test, expect } from '@playwright/test';

test('outreach page renders sequence table', async ({ page }) => {
  await page.goto('/outreach');
  await expect(page.getByText(/sequenced recruiter messaging/i)).toBeVisible();
});
