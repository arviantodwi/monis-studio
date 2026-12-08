// @vitest-environment happy-dom
import { createElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider, createStore } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import type { StudioProgress } from '@/lib/studio/preload';
import { hydratedAtom, studioSetupAtom, themeAtom, workspaceKeyAtom } from '@/state/studio/atoms';
import { StudioEntry } from './studio-entry';

const mocks = vi.hoisted(() => ({ configuratorRenders: 0 }));

vi.mock('../configurator/studio-configurator', () => ({
  default: () => {
    mocks.configuratorRenders += 1;
    return createElement('div', { 'data-configurator': '' });
  },
}));

vi.mock('@/lib/studio/preload', () => ({
  watchStudioImages(report: (progress: StudioProgress) => void) {
    report({ status: 'ready', ready: 1, total: 1, viewport: 'test', images: new Map() });
    return () => {};
  },
}));

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  mocks.configuratorRenders = 0;
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('does not re-render StudioEntry when only the setup changes', async () => {
  const store = createStore();
  store.set(hydratedAtom, true);
  await act(() => root.render(createElement(Provider, { store }, createElement(StudioEntry))));
  expect(mocks.configuratorRenders).toBe(1);

  await act(() => {
    store.set(studioSetupAtom, {
      desk: { id: 'oak-sit-stand', t: 0.5 },
      furniture: {},
    });
  });
  expect(mocks.configuratorRenders).toBe(1);

  await act(() => {
    store.set(themeAtom, 'night');
  });
  expect(mocks.configuratorRenders).toBe(2);

  await act(() => {
    store.set(workspaceKeyAtom, 1);
  });
  expect(mocks.configuratorRenders).toBe(3);
});
