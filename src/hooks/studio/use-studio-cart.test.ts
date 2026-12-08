// @vitest-environment happy-dom
import { createElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider, createStore } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { emptySetup, type StudioSetup } from '@/lib/studio/setup';
import { hydratedAtom, studioSetupAtom, themeAtom } from '@/state/studio/atoms';
import { useStudioCart } from './use-studio-cart';

const fullSetup = {
  desk: { id: 'oak-sit-stand', t: 0.5 },
  furniture: { chair: { id: 'mesh-chair', x: 0.2, y: 0.9 } },
} as const satisfies StudioSetup;

function Probe() {
  const { items, theme, confirmedPeriod, confirmationHeading, confirmRental, removeItem } =
    useStudioCart();
  return createElement(
    'div',
    { 'data-theme': theme, 'data-period': confirmedPeriod ?? 'none' },
    createElement('h1', { ref: confirmationHeading, tabIndex: -1 }, 'Delivery'),
    createElement('span', { 'data-items': '' }, items.map(({ name }) => name).join(',')),
    createElement(
      'button',
      { 'data-confirm': '', onClick: () => confirmRental('month') },
      'Confirm',
    ),
    createElement(
      'button',
      { 'data-remove': '', onClick: () => removeItem('chair') },
      'Remove chair',
    ),
  );
}

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('derives cart items and removes one without touching the rest', async () => {
  const store = createStore();
  store.set(studioSetupAtom, fullSetup);
  store.set(hydratedAtom, true);
  store.set(themeAtom, 'night');
  await act(() => root.render(createElement(Provider, { store }, createElement(Probe))));

  expect(host.querySelector('[data-items]')?.textContent).toBe('Oak Sit-Stand,Mesh Chair');
  expect(host.querySelector('[data-theme]')?.getAttribute('data-theme')).toBe('night');
  await act(() => host.querySelector<HTMLButtonElement>('[data-remove]')!.click());
  expect(store.get(studioSetupAtom)).toEqual({
    desk: fullSetup.desk,
    furniture: {},
  });
});

it('confirms a period, clears the workspace and focuses the delivery heading', async () => {
  const store = createStore();
  store.set(studioSetupAtom, fullSetup);
  store.set(hydratedAtom, true);
  await act(() => root.render(createElement(Provider, { store }, createElement(Probe))));
  expect(host.querySelector('[data-period]')?.getAttribute('data-period')).toBe('none');

  await act(() => host.querySelector<HTMLButtonElement>('[data-confirm]')!.click());
  expect(host.querySelector('[data-period]')?.getAttribute('data-period')).toBe('month');
  expect(store.get(studioSetupAtom)).toEqual(emptySetup);
  expect(localStorage.getItem('monis-studio-placed-desk')).toBeNull();
  expect(document.activeElement).toBe(host.querySelector('h1'));
});
