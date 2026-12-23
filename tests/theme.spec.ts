import { test, expect } from '@playwright/test';

const base = process.env.TEST_BASE_PATH || '/';

test('theme survives reloads and navigation in both modes', async ({ page }) => {
  await page.goto(base);
  const toggle = page.getByRole('button', { name: '다크 모드' });
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  for (const theme of ['dark', 'light']) {
    await toggle.click();
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe(theme);
    await page.reload();
    await expect(page.locator('html')).toHaveCSS('color-scheme', theme);
    await expect(toggle).toHaveAttribute('aria-pressed', String(theme === 'dark'));
    await page.goto(theme === 'dark' ? base + 'projects/db-fleet-ops/' : base);
    await expect(page.locator('html')).toHaveCSS('color-scheme', theme);
  }
});
