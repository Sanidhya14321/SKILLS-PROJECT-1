import { test, expect } from '@playwright/test';

test('pipeline page renders', async ({ page }) => {
  await page.goto('/pipeline/demo-job');
  await expect(page.getByText(/stage movement board/i)).toBeVisible();
});
