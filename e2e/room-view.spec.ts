import { expect, test } from '@playwright/test';
import {
  dragCatalogTile,
  fullSetup,
  openCategory,
  readSetup,
  seedSetup,
  waitForStudio,
} from './helpers';

test('drags the desk, chair, monitor, and lamp into the room', async ({ page }) => {
  await waitForStudio(page);

  const room = await page.locator('[data-studio-view]').boundingBox();
  if (!room) throw new Error('Studio room is not visible');
  const dropX = room.x + room.width * 0.33;

  await openCategory(page, 'desk');
  await dragCatalogTile(page, 'oak-sit-stand-tile', {
    x: dropX,
    y: room.y + room.height * 0.55,
  });

  const desk = page.getByRole('group', { name: 'Move Oak Sit-Stand' });
  await expect(desk).toBeVisible();
  const deskBox = await desk.boundingBox();
  if (!deskBox) throw new Error('Placed desk is not visible');

  let setup = await readSetup(page);
  expect(setup?.id).toBe('oak-sit-stand');
  expect(setup?.t).toBeGreaterThan(0);

  await openCategory(page, 'chair');
  await dragCatalogTile(page, 'mesh-chair-tile', {
    x: room.x + room.width * 0.3,
    y: room.y + room.height * 0.8,
  });
  await expect(page.getByRole('group', { name: 'Move Mesh Chair' })).toBeVisible();
  setup = await readSetup(page);
  expect(setup?.furniture?.chair.id).toBe('mesh-chair');

  await openCategory(page, 'monitor');
  await dragCatalogTile(page, 'curved-monitor-tile', {
    x: deskBox.x + deskBox.width / 2,
    y: deskBox.y + deskBox.height * 0.12,
  });
  await expect(page.getByRole('group', { name: 'Move Curved Monitor' })).toBeVisible();
  setup = await readSetup(page);
  expect(setup?.furniture?.monitor.id).toBe('curved-monitor');

  await openCategory(page, 'lamp');
  await dragCatalogTile(page, 'desk-lamp-tile', {
    x: deskBox.x + deskBox.width * 0.8,
    y: deskBox.y + deskBox.height * 0.12,
  });
  await expect(page.getByRole('group', { name: 'Move Desk Lamp' })).toBeVisible();
  setup = await readSetup(page);
  expect(setup?.furniture?.lamp.id).toBe('desk-lamp');

  await expect(page.getByText('Items (4)')).toBeVisible();
  await expect(page.getByText('US$68/wk')).toBeVisible();
});

test('moves and removes a placed desk with the keyboard', async ({ page }) => {
  await seedSetup(page, { id: 'oak-sit-stand', t: 0.5 });
  await waitForStudio(page);

  const desk = page.getByRole('group', { name: 'Move Oak Sit-Stand' });
  await expect(desk).toBeVisible();
  await desk.focus();
  await page.keyboard.press('ArrowRight');

  await expect.poll(async () => (await readSetup(page))?.t).toBeGreaterThan(0.5);

  await page.keyboard.press('Delete');
  await expect(desk).toHaveCount(0);
  await expect.poll(async () => await readSetup(page)).toBeNull();
});

test('toggles Day and Night from the topbar and the wall switch', async ({ page }) => {
  await waitForStudio(page);

  const theme = page.locator('.studio-theme').first();
  const logo = page.getByRole('img', { name: 'monis Studio' });
  const wallSwitch = page.getByRole('switch', { name: 'Night lighting' });

  await expect(theme).toHaveAttribute('data-theme', 'day');
  await expect(logo).toHaveAttribute('src', /monis-studio\.svg/);
  await expect(wallSwitch).toHaveAttribute('aria-checked', 'false');

  await page
    .getByRole('group', { name: 'Lighting' })
    .getByRole('button', { name: 'Night' })
    .click();
  await expect(theme).toHaveAttribute('data-theme', 'night');
  await expect(logo).toHaveAttribute('src', /monis-studio-night\.svg/);
  await expect(wallSwitch).toHaveAttribute('aria-checked', 'true');

  await wallSwitch.click();
  await expect(theme).toHaveAttribute('data-theme', 'day');
  await expect(logo).toHaveAttribute('src', /monis-studio\.svg/);
  await expect(wallSwitch).toHaveAttribute('aria-checked', 'false');
});

test('resets the setup from the options menu', async ({ page }) => {
  await seedSetup(page, fullSetup);
  await waitForStudio(page);

  await page.getByRole('button', { name: 'More options' }).click();
  await page.getByRole('button', { name: 'Reset setup' }).click();

  await expect(page.getByText('Setup reset')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Move Oak Sit-Stand' })).toHaveCount(0);
  await expect(page.getByText('Items (0)')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Room View' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(await readSetup(page)).toBeNull();
});
