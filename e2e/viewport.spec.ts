import { expect, test } from '@playwright/test';

const heroName = /find your signature chair, desk, monitor, or lamp/i;

test('renders the supported layout at 1024 and 1440', async ({ page }, testInfo) => {
  const width = testInfo.project.name === 'desktop-1024' ? 1024 : 1440;

  await page.goto('/');

  await expect(page.getByRole('heading', { name: heroName })).toBeVisible();
  await expect(page.locator('.unsupported-viewport')).toBeHidden();
  expect(await page.evaluate(() => window.innerWidth)).toBe(width);
});

test('keeps the home page within the viewport on large desktop screens', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1024', 'runs once');

  const viewports = [
    { width: 1366, height: 768 },
    { width: 1600, height: 900 },
    { width: 1648, height: 991 },
    { width: 1920, height: 991 },
    { width: 1920, height: 1080 },
    { width: 2560, height: 1440 },
    { width: 3440, height: 1440 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: heroName })).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => true));

    const { scrollHeight, innerHeight } = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      innerHeight: window.innerHeight,
    }));

    expect(
      scrollHeight,
      `home page overflows at ${viewport.width}x${viewport.height}: ${scrollHeight}px > ${innerHeight}px`,
    ).toBeLessThanOrEqual(innerHeight);
  }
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
