import { expect, type Page } from '@playwright/test';

export const STORAGE_KEY = 'monis-studio-placed-desk';
export const READY_TIMEOUT = 90_000;

export type StoredSetup = {
  id?: string;
  t?: number;
  furniture?: Record<string, { id: string; x: number; y: number }>;
};

export const fullSetup: StoredSetup = {
  id: 'oak-sit-stand',
  t: 0.1761962202050383,
  furniture: {
    chair: { id: 'mesh-chair', x: 0.3782241014799154, y: 0.9636633680491196 },
    monitor: { id: 'curved-monitor', x: 0.4843825774926565, y: 1 },
    lamp: { id: 'desk-lamp', x: 0.7776725702741761, y: 1 },
  },
};

export async function seedSetup(page: Page, setup: StoredSetup | string | null = fullSetup) {
  const raw = typeof setup === 'string' ? setup : setup === null ? null : JSON.stringify(setup);
  await page.goto('/');
  await page.evaluate(
    ({ key, value }) => {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    },
    { key: STORAGE_KEY, value: raw },
  );
}

export async function waitForStudio(page: Page) {
  await page.goto('/studio');
  await expect(page.getByRole('button', { name: 'Room View' })).toBeVisible({
    timeout: READY_TIMEOUT,
  });
}

export async function readSetup(page: Page): Promise<StoredSetup | null> {
  const raw = await page.evaluate((key) => window.localStorage.getItem(key), STORAGE_KEY);
  return raw ? (JSON.parse(raw) as StoredSetup) : null;
}

export async function openCategory(page: Page, category: 'desk' | 'chair' | 'monitor' | 'lamp') {
  const header = page.locator(`#${category}-category`);
  if ((await header.getAttribute('aria-expanded')) !== 'true') await header.click();
  await expect(page.locator(`#${category}-options`)).toBeVisible();
}

export async function dragCatalogTile(
  page: Page,
  tileId: string,
  target: { x: number; y: number },
) {
  const tile = page.locator(`#${tileId}`);
  await tile.scrollIntoViewIfNeeded();
  const box = await tile.boundingBox();
  if (!box) throw new Error(`Catalog tile ${tileId} is not visible`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 20 });
  await page.mouse.up();
}
