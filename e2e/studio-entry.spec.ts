import { expect, test } from '@playwright/test';
import { fullSetup, READY_TIMEOUT, seedSetup, waitForStudio } from './helpers';

test('holds the workspace behind the loader until the assets are ready', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });

  await page.route('**/*', async (route) => {
    if (route.request().resourceType() === 'image') await gate;
    await route.continue();
  });

  await page.goto('/studio', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Preparing your studio' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Studio assets ready' })).toBeVisible();

  release();
  await expect(page.getByRole('button', { name: 'Room View' })).toBeVisible({
    timeout: READY_TIMEOUT,
  });
});

test('restores a saved setup', async ({ page }) => {
  await seedSetup(page, fullSetup);
  await waitForStudio(page);

  await expect(page.getByRole('group', { name: 'Move Oak Sit-Stand' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Move Mesh Chair' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Move Curved Monitor' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Move Desk Lamp' })).toBeVisible();
});

test('falls back to an empty workspace when storage is invalid', async ({ page }) => {
  await seedSetup(page, '{"id":"oak-sit-stand","t":');
  await waitForStudio(page);

  await expect(page.getByRole('group', { name: 'Move Oak Sit-Stand' })).toHaveCount(0);
  await page.locator('summary').filter({ hasText: 'Items (0)' }).click();
  await expect(page.getByText('No items added yet.')).toBeVisible();
});
