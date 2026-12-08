import { expect, test } from '@playwright/test';
import {
  fullSetup,
  openCategory,
  READY_TIMEOUT,
  readSetup,
  seedSetup,
  waitForStudio,
} from './helpers';

test('restores the workspace after a reload', async ({ page }) => {
  await waitForStudio(page);

  await openCategory(page, 'desk');
  await page.locator('#oak-sit-stand-tile').click();
  await expect(page.getByRole('group', { name: 'Move Oak Sit-Stand' })).toBeVisible();
  expect((await readSetup(page))?.id).toBe('oak-sit-stand');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Room View' })).toBeVisible({
    timeout: READY_TIMEOUT,
  });
  await expect(page.getByRole('group', { name: 'Move Oak Sit-Stand' })).toBeVisible();
});

test('updates a second tab through the storage event', async ({ page }) => {
  await waitForStudio(page);

  const second = await page.context().newPage();
  await second.goto('/studio');
  await expect(second.getByRole('button', { name: 'Room View' })).toBeVisible({
    timeout: READY_TIMEOUT,
  });

  await openCategory(page, 'desk');
  await page.locator('#oak-sit-stand-tile').click();

  await expect(page.getByRole('group', { name: 'Move Oak Sit-Stand' })).toBeVisible();
  await expect(second.getByRole('group', { name: 'Move Oak Sit-Stand' })).toBeVisible();
});

test('clears the saved workspace on checkout', async ({ page }) => {
  await seedSetup(page, fullSetup);
  await page.goto('/studio/cart');

  await page.getByRole('button', { name: 'Confirm and pay' }).click();
  await expect(page.getByRole('heading', { name: 'Your delivery is on the way' })).toBeVisible();

  expect(
    await page.evaluate((key) => localStorage.getItem(key), 'monis-studio-placed-desk'),
  ).toBeNull();
});
