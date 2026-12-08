// @vitest-environment happy-dom
import { createElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { useAtom, useAtomValue } from 'jotai';
import { createStore } from 'jotai/vanilla';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { emptySetup, restoreSetup, serializeSetup, type StudioSetup } from '@/lib/studio/setup';
import { hydratedAtom, studioSetupAtom } from '@/state/studio/atoms';
import { STUDIO_STORAGE_KEY } from '@/state/studio/setup-storage';
import { StudioEntry } from './studio-entry';
import { StudioSetupProvider } from './studio-setup-provider';

vi.mock('next/navigation', () => ({ usePathname: vi.fn(() => '/studio') }));

const savedSetup = {
  desk: { id: 'oak-sit-stand', t: 0.5 },
  furniture: {
    chair: { id: 'mesh-chair', x: 0.2, y: 0.97 },
    monitor: { id: 'curved-monitor', x: 0.32, y: 0.65 },
  },
} as const satisfies StudioSetup;

const renders: { hydrated: boolean; setup: StudioSetup }[] = [];

function Probe() {
  const setup = useAtomValue(studioSetupAtom);
  const hydrated = useAtomValue(hydratedAtom);
  renders.push({ hydrated, setup });
  return createElement(
    'p',
    { 'data-probe': '' },
    hydrated ? (setup.desk?.id ?? 'empty') : 'loading',
  );
}

function SetupButton({ label }: { label: string }) {
  const [setup, setSetup] = useAtom(studioSetupAtom);
  return createElement(
    'button',
    {
      'data-setup': label,
      onClick: () => setSetup({ desk: { id: 'chalk-sit-stand', t: 0.25 }, furniture: {} }),
    },
    setup.desk?.id ?? 'empty',
  );
}

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  localStorage.clear();
  renders.length = 0;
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

it('renders the loader on the server without touching the saved setup', () => {
  localStorage.setItem(STUDIO_STORAGE_KEY, serializeSetup(savedSetup)!);
  const html = renderToStaticMarkup(
    createElement(StudioSetupProvider, null, createElement(StudioEntry)),
  );
  expect(html).toContain('Preparing your studio');
  expect(html).toContain('data-theme="day"');
  expect(html).not.toContain('Oak Sit-Stand');
});

it('restores the saved setup before marking the studio hydrated', async () => {
  localStorage.setItem(STUDIO_STORAGE_KEY, serializeSetup(savedSetup)!);
  const store = createStore();
  await act(() =>
    root.render(
      <StudioSetupProvider store={store}>
        <Probe />
      </StudioSetupProvider>,
    ),
  );

  expect(store.get(hydratedAtom)).toBe(true);
  expect(store.get(studioSetupAtom)).toEqual(savedSetup);
  expect(host.querySelector('[data-probe]')?.textContent).toBe('oak-sit-stand');
  expect(renders[0]).toEqual({ hydrated: false, setup: emptySetup });
  expect(renders.filter(({ hydrated }) => !hydrated).every(({ setup }) => !setup.desk)).toBe(true);
  expect(renders.at(-1)?.hydrated).toBe(true);
});

it('writes a normalized setup back to storage', async () => {
  const legacy = JSON.stringify({ id: 'oak-sit-stand', x: 0.4 });
  localStorage.setItem(STUDIO_STORAGE_KEY, legacy);
  const store = createStore();
  await act(() =>
    root.render(
      <StudioSetupProvider store={store}>
        <Probe />
      </StudioSetupProvider>,
    ),
  );

  const restored = restoreSetup(legacy);
  expect(store.get(studioSetupAtom)).toEqual(restored);
  expect(localStorage.getItem(STUDIO_STORAGE_KEY)).toBe(serializeSetup(restored));
  expect(JSON.parse(localStorage.getItem(STUDIO_STORAGE_KEY)!)).not.toHaveProperty('x');
});

it('falls back to the empty setup and clears invalid storage', async () => {
  localStorage.setItem(STUDIO_STORAGE_KEY, '{invalid');
  const store = createStore();
  await act(() =>
    root.render(
      <StudioSetupProvider store={store}>
        <Probe />
      </StudioSetupProvider>,
    ),
  );

  expect(store.get(hydratedAtom)).toBe(true);
  expect(store.get(studioSetupAtom)).toEqual(emptySetup);
  expect(localStorage.getItem(STUDIO_STORAGE_KEY)).toBeNull();
  expect(host.querySelector('[data-probe]')?.textContent).toBe('empty');
});

it('still hydrates when browser storage throws', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
    throw new Error('blocked');
  });

  const store = createStore();
  await act(() =>
    root.render(
      <StudioSetupProvider store={store}>
        <Probe />
      </StudioSetupProvider>,
    ),
  );

  expect(store.get(hydratedAtom)).toBe(true);
  expect(store.get(studioSetupAtom)).toEqual(emptySetup);
  expect(host.querySelector('[data-probe]')?.textContent).toBe('empty');
});

it('keeps two providers isolated', async () => {
  await act(() =>
    root.render(
      <>
        <StudioSetupProvider>
          <SetupButton label="first" />
        </StudioSetupProvider>
        <StudioSetupProvider>
          <SetupButton label="second" />
        </StudioSetupProvider>
      </>,
    ),
  );

  const first = host.querySelector<HTMLButtonElement>('[data-setup="first"]')!;
  const second = host.querySelector<HTMLButtonElement>('[data-setup="second"]')!;
  expect(first.textContent).toBe('empty');
  expect(second.textContent).toBe('empty');

  await act(() => first.click());
  expect(first.textContent).toBe('chalk-sit-stand');
  expect(second.textContent).toBe('empty');
});
