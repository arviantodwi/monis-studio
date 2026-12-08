import { expect, test } from '@playwright/test';

const heroName = /find your signature chair, desk, monitor, or lamp/i;

test('renders the supported layout at 1024 and 1440', async ({ page }, testInfo) => {
  const width = testInfo.project.name === 'desktop-1024' ? 1024 : 1440;

  await page.goto('/');

  await expect(page.getByRole('heading', { name: heroName })).toBeVisible();
  await expect(page.locator('.unsupported-viewport')).toBeHidden();
  expect(await page.evaluate(() => window.innerWidth)).toBe(width);
});

test('shows the unsupported notice below 1024 and restores on widening', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 768 });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'This screen is too narrow' })).toBeVisible();
  await expect(page.getByText('Use a window at least 1024px wide.')).toBeVisible();
  await expect(page.locator('.desktop-viewport')).toBeHidden();

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByRole('heading', { name: heroName })).toBeVisible();
  await expect(page.locator('.unsupported-viewport')).toBeHidden();
});
