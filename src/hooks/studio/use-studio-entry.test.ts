// @vitest-environment happy-dom
import { createElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider, createStore } from 'jotai';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { hydratedAtom, themeAtom, workspaceKeyAtom } from '@/state/studio/atoms';
import { useStudioEntry } from './use-studio-entry';

const mocks = vi.hoisted(() => ({
  watch: vi.fn(),
  progress: undefined as { status: string; reloadOnRetry?: boolean } | undefined,
}));

vi.mock('@/lib/studio/preload', () => ({
  watchStudioImages(report: (progress: unknown) => void) {
    mocks.watch();
    report(
      mocks.progress ?? {
        status: 'ready',
        ready: 1,
        total: 1,
        viewport: 'test',
        images: new Map(),
      },
    );
    return () => {};
  },
}));

function Probe() {
  const { progress, theme, workspaceKey, retry } = useStudioEntry();
  return createElement(
    'div',
    {
      'data-status': progress?.status ?? 'idle',
      'data-theme': theme,
      'data-key': workspaceKey,
    },
    createElement('button', { onClick: retry }, 'retry'),
  );
}

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  mocks.watch.mockClear();
  mocks.progress = undefined;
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

it('watches the prepared images only after hydration and restarts on retry', async () => {
  const store = createStore();
  store.set(themeAtom, 'night');
  store.set(workspaceKeyAtom, 2);
  await act(() => root.render(createElement(Provider, { store }, createElement(Probe))));
  expect(mocks.watch).not.toHaveBeenCalled();
  expect(host.querySelector('[data-status]')?.getAttribute('data-status')).toBe('idle');

  await act(() => store.set(hydratedAtom, true));
  const probe = host.querySelector('[data-status]')!;
  expect(probe.getAttribute('data-status')).toBe('ready');
  expect(probe.getAttribute('data-theme')).toBe('night');
  expect(probe.getAttribute('data-key')).toBe('2');
  expect(mocks.watch).toHaveBeenCalledTimes(1);

  await act(() => host.querySelector<HTMLButtonElement>('button')!.click());
  expect(mocks.watch).toHaveBeenCalledTimes(2);
});

it('reloads the document when the failed font cannot be retried', async () => {
  mocks.progress = { status: 'error', reloadOnRetry: true };
  const reload = vi.fn();
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...window.location, reload },
  });
  const store = createStore();
  store.set(hydratedAtom, true);
  await act(() => root.render(createElement(Provider, { store }, createElement(Probe))));
  expect(host.querySelector('[data-status]')?.getAttribute('data-status')).toBe('error');

  await act(() => host.querySelector<HTMLButtonElement>('button')!.click());
  expect(reload).toHaveBeenCalledTimes(1);
  expect(mocks.watch).toHaveBeenCalledTimes(1);
});
