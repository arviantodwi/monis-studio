// @vitest-environment happy-dom
import { usePathname } from 'next/navigation';
import { act, Activity } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createStore } from 'jotai/vanilla';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import type { StudioProgress } from '@/lib/studio/preload';
import { emptySetup } from '@/lib/studio/setup';
import { studioSetupAtom } from '@/state/studio/atoms';
import { StudioCart } from './studio-cart';
import { StudioEntry } from '../shell/studio-entry';
import { StudioSetupProvider } from '../shell/studio-setup-provider';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
vi.mock('@/lib/studio/preload', () => ({
  watchStudioImages(report: (progress: StudioProgress) => void) {
    report({ status: 'ready', ready: 1, total: 1, viewport: 'test', images: new Map() });
    return vi.fn();
  },
}));

const storageKey = 'monis-studio-placed-desk';
// The router reuses the same page elements when it reveals a cached route.
const workspacePage = (
  <div data-route="/studio">
    <StudioEntry />
  </div>
);
const cartPage = (
  <div data-route="/studio/cart">
    <StudioCart />
  </div>
);
let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  localStorage.removeItem(storageKey);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function visit(path: '/studio' | '/studio/cart') {
  vi.mocked(usePathname).mockReturnValue(path);
  await act(() =>
    root.render(
      <StudioSetupProvider>
        <Activity mode={path === '/studio' ? 'visible' : 'hidden'}>{workspacePage}</Activity>
        <Activity mode={path === '/studio/cart' ? 'visible' : 'hidden'}>{cartPage}</Activity>
      </StudioSetupProvider>,
    ),
  );
  return host.querySelector<HTMLElement>(`[data-route="${path}"]`)!;
}

async function switchToNight(studio: HTMLElement) {
  const night = [
    ...studio.querySelectorAll<HTMLButtonElement>('[aria-label="Lighting"] button'),
  ].find((button) => button.textContent === 'Night')!;
  await act(() => night.click());
  expect(studio.querySelector('header img')?.getAttribute('src')).toBe(
    '/brand/monis-studio-night.svg',
  );
}

it('keeps the workspace view and lighting when visiting the cart without paying', async () => {
  const studio = await visit('/studio');
  const header = studio.querySelector('header')!;
  expect(header.querySelector('a')?.getAttribute('href')).toBe('/');
  const views = [...header.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')];
  expect(views.map((button) => button.textContent)).toEqual(['Room View', 'Desk View']);
  await act(() => views[1].click());
  expect(views[1].getAttribute('aria-pressed')).toBe('true');
  await switchToNight(studio);

  const cart = await visit('/studio/cart');
  expect(cart.querySelector('header img')?.getAttribute('src')).toBe(
    '/brand/monis-studio-night.svg',
  );
  expect(cart.querySelector('header button')).toBeNull();
  expect(cart.querySelector('main h2')?.textContent).toBe('Your cart is empty');
  expect(cart.querySelector('main a')?.textContent).toBe('Return to studio');
  expect(cart.querySelector('main button')).toBeNull();
  expect(cart.querySelector('.studio-delivery-truck')).toBeNull();
  await visit('/studio');
  expect(studio.querySelector('[data-theme]')?.getAttribute('data-theme')).toBe('night');
  expect(studio.querySelector('[data-studio-view]')?.getAttribute('data-studio-view')).toBe('desk');
});

it('confirms the selected period, clears the saved setup and reopens an empty cart', async () => {
  localStorage.setItem(storageKey, JSON.stringify({ id: 'oak-sit-stand', t: 0.5 }));
  const cart = await visit('/studio/cart');
  const header = cart.querySelector('header')!;
  const [logo, back] = header.querySelectorAll('a');
  expect(logo.getAttribute('href')).toBe('/studio');
  expect(logo.querySelector('img')?.getAttribute('src')).toBe('/brand/monis-studio.svg');
  expect(header.querySelector('button')).toBeNull();
  expect(back.getAttribute('href')).toBe('/studio');
  expect(back.textContent).toBe('Back to studio');
  expect(back.lastChild).toBe(back.querySelector('svg'));

  expect(cart.querySelector('aside')?.textContent).toContain('$34/wk');
  await act(() => cart.querySelector<HTMLInputElement>('input[value="month"]')!.click());
  expect(cart.querySelector('aside')?.textContent).toContain('$136/mo');
  const action = cart.querySelector<HTMLButtonElement>('aside button')!;
  expect(action.textContent).toBe('Confirm and pay');
  expect(action.querySelector('svg')).toBeNull();
  await act(() => action.click());
  const heading = cart.querySelector('h1');
  expect(heading?.textContent).toBe('Your delivery is on the way');
  expect(document.activeElement).toBe(heading);
  expect(cart.querySelector('main p')?.textContent).toContain('monthly workspace rental');
  expect(cart.querySelector('.studio-delivery-truck')).not.toBeNull();
  expect(cart.querySelector('aside')).toBeNull();
  expect(cart.querySelector('#cart-items-heading')).toBeNull();
  const design = cart.querySelector('main a');
  expect(design?.textContent).toBe('Design new workspace');
  expect(design?.getAttribute('href')).toBe('/studio');
  expect(cart.querySelector('header')).toBe(header);
  expect(cart.querySelector('[data-theme]')?.getAttribute('data-theme')).toBe('day');
  expect(localStorage.getItem(storageKey)).toBeNull();

  await visit('/studio');
  await visit('/studio/cart');
  expect(cart.querySelector('main h2')?.textContent).toBe('Your cart is empty');
  expect(cart.querySelector('aside button')).toBeNull();
});

it('keeps a paid delivery in Night until the next workspace opens with fresh controls in Day', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      id: 'oak-sit-stand',
      t: 0.5,
      furniture: {
        chair: { id: 'mesh-chair', x: 0.2, y: 0.97 },
        monitor: { id: 'curved-monitor', x: 0.32, y: 0.65 },
        lamp: { id: 'desk-lamp', x: 1, y: 0 },
      },
    }),
  );
  const studio = await visit('/studio');
  const deskView = [...studio.querySelectorAll<HTMLButtonElement>('header button')].find(
    (button) => button.textContent === 'Desk View',
  )!;
  await act(() => deskView.click());
  await switchToNight(studio);
  studio.querySelector('details')!.open = true;
  expect(studio.querySelector('#desk-category')?.getAttribute('aria-expanded')).toBe('true');
  await act(() => studio.querySelector<HTMLButtonElement>('[aria-label="More options"]')!.click());
  expect(
    [...studio.querySelectorAll('#studio-options button')].map((button) => button.textContent),
  ).toEqual(['Reset setup']);

  const cart = await visit('/studio/cart');
  expect(cart.querySelectorAll('li')).toHaveLength(4);
  await act(() => cart.querySelector<HTMLButtonElement>('aside button')!.click());
  expect(cart.querySelector('#delivery-heading')).not.toBeNull();
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(cart.querySelector('[data-theme]')?.getAttribute('data-theme')).toBe('night');
  expect(cart.querySelector('header img')?.getAttribute('src')).toBe(
    '/brand/monis-studio-night.svg',
  );
  expect(cart.querySelectorAll('a[href="/studio"]')).toHaveLength(3);

  // All three links and a history return arrive at the same cached workspace.
  await visit('/studio');
  expect(studio.querySelector('[data-theme]')?.getAttribute('data-theme')).toBe('day');
  expect(studio.querySelector('[data-studio-view]')?.getAttribute('data-studio-view')).toBe('room');
  expect(studio.querySelector('#desk-category')?.getAttribute('aria-expanded')).toBe('false');
  expect(studio.querySelector('#studio-options')).toBeNull();
  expect(studio.querySelector('details')?.open).toBe(false);
  expect(studio.querySelector('summary')?.textContent).toBe('Items (0)');

  await switchToNight(studio);
  await visit('/studio/cart');
  await visit('/studio');
  expect(studio.querySelector('[data-theme]')?.getAttribute('data-theme')).toBe('night');
});

it('checks out the new workspace after confirming a previous rental', async () => {
  // happy-dom needs a nonzero workspace to place actual catalog items.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 1352, 760),
  );
  const studio = await visit('/studio');
  async function add(category: string, id: string) {
    await act(() => studio.querySelector<HTMLButtonElement>(`#${category}-category`)!.click());
    await act(() => studio.querySelector<HTMLButtonElement>(`#${id}-tile`)!.click());
  }

  await add('desk', 'oak-sit-stand');
  const cart = await visit('/studio/cart');
  expect(cart.querySelector('li h3')?.textContent).toBe('Oak Sit-Stand');
  await act(() => cart.querySelector<HTMLButtonElement>('aside button')!.click());
  expect(cart.querySelector('main a')?.textContent).toBe('Design new workspace');
  await visit('/studio');
  expect(studio.querySelector('summary')?.textContent).toBe('Items (0)');

  await add('desk', 'chalk-sit-stand');
  await add('chair', 'upholstered-chair');
  expect(studio.querySelector('summary')?.textContent).toBe('Items (2)');
  await visit('/studio/cart');
  expect([...cart.querySelectorAll('li h3')].map((heading) => heading.textContent)).toEqual([
    'Chalk Sit-Stand',
    'Upholstered Chair',
  ]);
  expect(cart.querySelector('aside')?.textContent).toContain('$35/wk');
  await act(() => cart.querySelector<HTMLButtonElement>('aside button')!.click());
  expect(cart.querySelector('#delivery-heading')).not.toBeNull();
  expect(localStorage.getItem(storageKey)).toBeNull();
});

it('restores the workspace setup after a reload', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      id: 'chalk-sit-stand',
      t: 0.25,
      furniture: { chair: { id: 'mesh-chair', x: 0.3, y: 0.9 } },
    }),
  );
  const studio = await visit('/studio');
  expect(studio.querySelector('summary')?.textContent).toBe('Items (2)');
  expect(studio.querySelector('section[aria-label="Setup cart"]')?.textContent).toContain(
    'Chalk Sit-Stand',
  );

  await act(() => root.unmount());
  root = createRoot(host);
  const reloaded = await visit('/studio');
  expect(reloaded.querySelector('summary')?.textContent).toBe('Items (2)');
  expect(reloaded.querySelector('section[aria-label="Setup cart"]')?.textContent).toContain(
    'Chalk Sit-Stand',
  );
});

it('clears the setup atom and saved placements when confirming payment', async () => {
  localStorage.setItem(storageKey, JSON.stringify({ id: 'oak-sit-stand', t: 0.5 }));
  const store = createStore();
  vi.mocked(usePathname).mockReturnValue('/studio/cart');
  await act(() =>
    root.render(
      <StudioSetupProvider store={store}>
        <Activity mode="hidden">{workspacePage}</Activity>
        <Activity mode="visible">{cartPage}</Activity>
      </StudioSetupProvider>,
    ),
  );
  const cart = host.querySelector<HTMLElement>('[data-route="/studio/cart"]')!;
  expect(store.get(studioSetupAtom).desk?.id).toBe('oak-sit-stand');

  await act(() => cart.querySelector<HTMLButtonElement>('aside button')!.click());
  expect(store.get(studioSetupAtom)).toEqual(emptySetup);
  expect(localStorage.getItem(storageKey)).toBeNull();
});

it('resets the setup to an empty Room View in Day and closes local controls', async () => {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      id: 'oak-sit-stand',
      t: 0.5,
      furniture: { chair: { id: 'mesh-chair', x: 0.2, y: 0.97 } },
    }),
  );
  const studio = await visit('/studio');
  const deskView = [...studio.querySelectorAll<HTMLButtonElement>('header button')].find(
    (button) => button.textContent === 'Desk View',
  )!;
  await act(() => deskView.click());
  await switchToNight(studio);
  expect(studio.querySelector('#desk-category')?.getAttribute('aria-expanded')).toBe('true');
  await act(() => studio.querySelector<HTMLButtonElement>('[aria-label="More options"]')!.click());
  const reset = [...studio.querySelectorAll<HTMLButtonElement>('#studio-options button')].find(
    (button) => button.textContent === 'Reset setup',
  )!;
  await act(() => reset.click());

  expect(studio.querySelector('[data-theme]')?.getAttribute('data-theme')).toBe('day');
  expect(studio.querySelector('[data-studio-view]')?.getAttribute('data-studio-view')).toBe('room');
  expect(studio.querySelector('#desk-category')?.getAttribute('aria-expanded')).toBe('false');
  expect(studio.querySelector('#studio-options')).toBeNull();
  expect(studio.querySelector('summary')?.textContent).toBe('Items (0)');
  expect(localStorage.getItem(storageKey)).toBeNull();
  expect(studio.querySelector('.studio-toast-in')?.textContent).toBe('Setup reset');
});

it('updates the cart total when another tab saves a setup', async () => {
  const studio = await visit('/studio');
  const card = studio.querySelector('section[aria-label="Setup cart"]')!;
  expect(card.textContent).toContain('US$0');

  await act(() => {
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: storageKey,
        newValue: JSON.stringify({
          id: 'oak-sit-stand',
          t: 0.5,
          furniture: { chair: { id: 'mesh-chair', x: 0.2, y: 0.9 } },
        }),
      }),
    );
  });
  expect(card.textContent).toContain('US$46');
  expect(studio.querySelector('summary')?.textContent).toBe('Items (2)');
});
