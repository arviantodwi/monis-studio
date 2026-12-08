// @vitest-environment happy-dom
import { createElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider, createStore, useAtomValue } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import {
  cartItemsAtom,
  hydratedAtom,
  resetStudioAtom,
  startNewWorkspaceAtom,
  studioSetupAtom,
  themeAtom,
  viewAtom,
  weeklyTotalAtom,
  workspaceKeyAtom,
} from './studio-atoms';
import { emptySetup, serializeSetup, type StudioSetup } from './studio-setup';
import { STUDIO_STORAGE_KEY, readStoredSetup, studioSetupStorage } from './studio-setup-storage';

const deskSetup = {
  desk: { id: 'oak-sit-stand', t: 0.5 },
  furniture: {},
} as const satisfies StudioSetup;

const fullSetup = {
  desk: { id: 'oak-sit-stand', t: 0.64 },
  furniture: {
    chair: { id: 'mesh-chair', x: 0.27, y: 0.94 },
    monitor: { id: 'curved-monitor', x: 0.38, y: 0.5 },
    lamp: { id: 'desk-lamp', x: 0.98, y: 0.57 },
  },
} as const satisfies StudioSetup;

let root: Root | null = null;
let host: HTMLDivElement | null = null;

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
});

afterEach(async () => {
  if (root) await act(() => root!.unmount());
  host?.remove();
  root = null;
  host = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('starts from the empty workspace defaults', () => {
  const store = createStore();
  expect(store.get(studioSetupAtom)).toEqual(emptySetup);
  expect(store.get(hydratedAtom)).toBe(false);
  expect(store.get(themeAtom)).toBe('day');
  expect(store.get(viewAtom)).toBe('room');
  expect(store.get(workspaceKeyAtom)).toBe(0);
  expect(store.get(cartItemsAtom)).toEqual([]);
  expect(store.get(weeklyTotalAtom)).toBe(0);
});

it('accepts direct and functional setup updates and saves them', () => {
  const store = createStore();
  store.set(studioSetupAtom, deskSetup);
  expect(store.get(studioSetupAtom)).toEqual(deskSetup);
  expect(localStorage.getItem(STUDIO_STORAGE_KEY)).toBe(serializeSetup(deskSetup));

  store.set(studioSetupAtom, (current) => ({
    ...current,
    furniture: { ...current.furniture, chair: { id: 'mesh-chair', x: 0.2, y: 0.9 } },
  }));
  expect(store.get(studioSetupAtom).furniture.chair?.id).toBe('mesh-chair');
  expect(JSON.parse(localStorage.getItem(STUDIO_STORAGE_KEY)!).furniture.chair.id).toBe(
    'mesh-chair',
  );
});

it('derives cart items and the weekly total from the saved setup', () => {
  const store = createStore();
  store.set(studioSetupAtom, fullSetup);
  expect(store.get(cartItemsAtom).map(({ id }) => id)).toEqual([
    'oak-sit-stand',
    'mesh-chair',
    'curved-monitor',
    'desk-lamp',
  ]);
  expect(store.get(weeklyTotalAtom)).toBe(6800);
});

it('caches derived atoms until their setup dependency changes', () => {
  const store = createStore();
  store.set(studioSetupAtom, fullSetup);
  const items = store.get(cartItemsAtom);
  const total = store.get(weeklyTotalAtom);
  expect(store.get(cartItemsAtom)).toBe(items);
  expect(store.get(weeklyTotalAtom)).toBe(total);

  store.set(themeAtom, 'night');
  store.set(viewAtom, 'desk');
  expect(store.get(cartItemsAtom)).toBe(items);
  expect(store.get(weeklyTotalAtom)).toBe(total);

  store.set(studioSetupAtom, (current) => ({ ...current }));
  expect(store.get(cartItemsAtom)).not.toBe(items);
  expect(store.get(weeklyTotalAtom)).toBe(total);
});

it('notifies store subscribers for setup, derived items and totals', () => {
  const store = createStore();
  const setups: StudioSetup[] = [];
  const itemCounts: number[] = [];
  const totals: number[] = [];
  const unsubscribeSetup = store.sub(studioSetupAtom, () =>
    setups.push(store.get(studioSetupAtom)),
  );
  const unsubscribeItems = store.sub(cartItemsAtom, () =>
    itemCounts.push(store.get(cartItemsAtom).length),
  );
  const unsubscribeTotal = store.sub(weeklyTotalAtom, () =>
    totals.push(store.get(weeklyTotalAtom)),
  );

  store.set(studioSetupAtom, deskSetup);
  store.set(studioSetupAtom, (current) => ({
    ...current,
    furniture: { chair: { id: 'mesh-chair', x: 0.2, y: 0.9 } },
  }));
  expect(setups).toHaveLength(2);
  expect(setups[0]).toEqual(deskSetup);
  expect(setups[1].furniture.chair?.id).toBe('mesh-chair');
  expect(itemCounts).toEqual([1, 2]);
  expect(totals).toEqual([3400, 4600]);

  unsubscribeSetup();
  unsubscribeItems();
  unsubscribeTotal();
  store.set(studioSetupAtom, emptySetup);
  expect(setups).toHaveLength(2);
  expect(itemCounts).toHaveLength(2);
  expect(totals).toHaveLength(2);
});

it('resets to an empty Room View in Day without changing the workspace key', () => {
  const store = createStore();
  store.set(studioSetupAtom, fullSetup);
  store.set(themeAtom, 'night');
  store.set(viewAtom, 'desk');
  store.set(workspaceKeyAtom, 3);

  store.set(resetStudioAtom);
  expect(store.get(studioSetupAtom)).toEqual(emptySetup);
  expect(store.get(themeAtom)).toBe('day');
  expect(store.get(viewAtom)).toBe('room');
  expect(store.get(workspaceKeyAtom)).toBe(3);
  expect(localStorage.getItem(STUDIO_STORAGE_KEY)).toBeNull();
});

it('starts a new empty Room workspace while preserving the theme', () => {
  const store = createStore();
  store.set(studioSetupAtom, fullSetup);
  store.set(themeAtom, 'night');
  store.set(viewAtom, 'desk');
  store.set(workspaceKeyAtom, 2);

  store.set(startNewWorkspaceAtom);
  expect(store.get(studioSetupAtom)).toEqual(emptySetup);
  expect(store.get(viewAtom)).toBe('room');
  expect(store.get(workspaceKeyAtom)).toBe(3);
  expect(store.get(themeAtom)).toBe('night');
  expect(localStorage.getItem(STUDIO_STORAGE_KEY)).toBeNull();
});

it('keeps two stores isolated', () => {
  const first = createStore();
  const second = createStore();
  first.set(studioSetupAtom, deskSetup);
  first.set(themeAtom, 'night');
  expect(first.get(studioSetupAtom)).toEqual(deskSetup);
  expect(first.get(weeklyTotalAtom)).toBe(3400);
  expect(second.get(studioSetupAtom)).toEqual(emptySetup);
  expect(second.get(weeklyTotalAtom)).toBe(0);
  expect(second.get(themeAtom)).toBe('day');
});

it('restores valid, legacy, invalid and missing saves', () => {
  const serialized = serializeSetup(fullSetup)!;
  localStorage.setItem(STUDIO_STORAGE_KEY, serialized);
  expect(readStoredSetup()).toEqual(fullSetup);

  const legacy = JSON.stringify({ id: 'chalk-sit-stand', x: 0.55 });
  localStorage.setItem(STUDIO_STORAGE_KEY, legacy);
  const restored = readStoredSetup();
  expect(restored.desk?.id).toBe('chalk-sit-stand');
  expect(restored.desk?.t).toBeGreaterThan(0);
  expect(restored.desk?.t).toBeLessThan(1);

  localStorage.setItem(STUDIO_STORAGE_KEY, '{invalid');
  expect(readStoredSetup()).toEqual(emptySetup);

  localStorage.removeItem(STUDIO_STORAGE_KEY);
  expect(readStoredSetup()).toEqual(emptySetup);
});

it('removes the key when an empty setup is written and supports removal', () => {
  localStorage.setItem(STUDIO_STORAGE_KEY, serializeSetup(fullSetup)!);
  studioSetupStorage.setItem(STUDIO_STORAGE_KEY, emptySetup);
  expect(localStorage.getItem(STUDIO_STORAGE_KEY)).toBeNull();

  studioSetupStorage.setItem(STUDIO_STORAGE_KEY, fullSetup);
  expect(localStorage.getItem(STUDIO_STORAGE_KEY)).toBe(serializeSetup(fullSetup));
  studioSetupStorage.removeItem(STUDIO_STORAGE_KEY);
  expect(localStorage.getItem(STUDIO_STORAGE_KEY)).toBeNull();
});

it('survives storage that throws', () => {
  const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(readStoredSetup()).toEqual(emptySetup);
  getItem.mockRestore();

  const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(() => studioSetupStorage.setItem(STUDIO_STORAGE_KEY, fullSetup)).not.toThrow();
  setItem.mockRestore();

  const removeItem = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  expect(() => studioSetupStorage.removeItem(STUDIO_STORAGE_KEY)).not.toThrow();
  removeItem.mockRestore();
});

it("applies another tab's storage event to the setup and derived cart", async () => {
  const store = createStore();
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
  function Reader() {
    const setup = useAtomValue(studioSetupAtom);
    return createElement('span', { 'data-desk': setup.desk?.id ?? 'none' });
  }
  await act(() => root!.render(createElement(Provider, { store }, createElement(Reader))));
  expect(host.querySelector('[data-desk]')?.getAttribute('data-desk')).toBe('none');

  await act(() => {
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: STUDIO_STORAGE_KEY,
        newValue: serializeSetup(deskSetup),
      }),
    );
  });
  expect(store.get(studioSetupAtom)).toEqual(deskSetup);
  expect(store.get(cartItemsAtom).map(({ id }) => id)).toEqual(['oak-sit-stand']);
  expect(store.get(weeklyTotalAtom)).toBe(3400);
  expect(host.querySelector('[data-desk]')?.getAttribute('data-desk')).toBe('oak-sit-stand');

  await act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key: STUDIO_STORAGE_KEY, newValue: null }));
  });
  expect(store.get(studioSetupAtom)).toEqual(emptySetup);
  expect(store.get(weeklyTotalAtom)).toBe(0);
});
