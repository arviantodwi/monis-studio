import { expect, test } from '@playwright/test';
import { fullSetup, readSetup, seedSetup, waitForStudio } from './helpers';

test('lists the placed items and switches weekly and monthly totals', async ({ page }) => {
  await seedSetup(page, fullSetup);
  await page.goto('/studio/cart');

  await expect(page.getByRole('heading', { name: 'Your setup cart' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Oak Sit-Stand' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Mesh Chair' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Curved Monitor' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Desk Lamp' })).toBeVisible();

  const summary = page.locator('aside[aria-labelledby="rental-summary-heading"]');
  await expect(summary).toContainText('$68');
  await expect(summary).toContainText('/wk');

  await page.locator('label').filter({ hasText: 'Monthly' }).click();
  await expect(summary).toContainText('$272');
  await expect(summary).toContainText('/mo');
});

test('confirms before removing a desk with tabletop items', async ({ page }) => {
  await seedSetup(page, fullSetup);
  await page.goto('/studio/cart');

  await page.getByRole('button', { name: 'Remove Oak Sit-Stand' }).click();
  await expect(
    page.getByText(
      'Removing Oak Sit-Stand also removes Curved Monitor and Desk Lamp from your setup.',
    ),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Oak Sit-Stand' })).toBeVisible();

  await page.getByRole('button', { name: 'Remove Oak Sit-Stand' }).click();
  await page.getByRole('button', { name: 'Remove these items' }).click();

  await expect(page.getByRole('heading', { name: 'Oak Sit-Stand' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Curved Monitor' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Desk Lamp' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Mesh Chair' })).toBeVisible();

  const setup = await readSetup(page);
  expect(setup?.id).toBeUndefined();
  expect(setup?.furniture?.monitor).toBeUndefined();
  expect(setup?.furniture?.lamp).toBeUndefined();
  expect(setup?.furniture?.chair.id).toBe('mesh-chair');
});

test('checks out, shows the delivery page, and opens a new empty workspace', async ({ page }) => {
  await seedSetup(page, fullSetup);
  await page.goto('/studio/cart');

  await page.locator('label').filter({ hasText: 'Monthly' }).click();
  await page.getByRole('button', { name: 'Confirm and pay' }).click();

  await expect(page.getByRole('heading', { name: 'Your delivery is on the way' })).toBeVisible();
  await expect(page.getByText('Your monthly workspace rental is confirmed.')).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), 'monis-studio-placed-desk')).toBe(
    null,
  );

  await page.getByRole('link', { name: 'Design new workspace' }).click();
  await expect(page).toHaveURL(/\/studio$/);
  await expect(page.getByRole('button', { name: 'Room View' })).toBeVisible({
    timeout: 90_000,
  });

  await expect(page.getByRole('group', { name: 'Move Oak Sit-Stand' })).toHaveCount(0);
  await expect(page.getByText('Items (0)')).toBeVisible();
});

test('keeps the Night theme in the cart', async ({ page }) => {
  await waitForStudio(page);

  await page
    .getByRole('group', { name: 'Lighting' })
    .getByRole('button', { name: 'Night' })
    .click();
  await expect(page.locator('.studio-theme').first()).toHaveAttribute('data-theme', 'night');

  await page.getByRole('link', { name: 'Checkout setup' }).click();
  await expect(page).toHaveURL(/\/studio\/cart$/);
  await expect(page.locator('.studio-theme').first()).toHaveAttribute('data-theme', 'night');
  await expect(page.getByRole('img', { name: 'monis Studio' })).toHaveAttribute(
    'src',
    /monis-studio-night\.svg/,
  );
});
