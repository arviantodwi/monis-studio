import { expect, test } from '@playwright/test';
import { fullSetup, readSetup, seedSetup, waitForStudio } from './helpers';

test('switches camera, travels the chair, shows tabletop items, and deletes the desk', async ({
  page,
}) => {
  await seedSetup(page, fullSetup);
  await waitForStudio(page);

  await page.getByRole('button', { name: 'Desk View' }).click();

  await expect(page.locator('[data-studio-view]')).toHaveAttribute('data-studio-view', 'desk');
  await expect(page.locator('[data-studio-camera="desk"]')).toBeVisible();
  await expect(page.locator('[data-studio-camera="room"]')).toBeHidden();
  await expect(page.getByRole('group', { name: 'Oak Sit-Stand' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Move Curved Monitor' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Move Desk Lamp' })).toBeVisible();

  const chairX = (await readSetup(page))?.furniture?.chair.x;
  await page.getByRole('group', { name: 'Move Mesh Chair' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await readSetup(page))?.furniture?.chair.x).not.toBe(chairX);

  await page.getByRole('group', { name: 'Oak Sit-Stand' }).focus();
  await page.keyboard.press('Delete');

  await expect(page.getByRole('group', { name: 'Move Curved Monitor' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Move Desk Lamp' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Move Mesh Chair' })).toBeVisible();

  const setup = await readSetup(page);
  expect(setup?.id).toBeUndefined();
  expect(setup?.furniture?.monitor).toBeUndefined();
  expect(setup?.furniture?.lamp).toBeUndefined();
  expect(setup?.furniture?.chair.id).toBe('mesh-chair');
});
