// @vitest-environment happy-dom
import { act, Activity } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { StudioCart } from './studio-cart';
import StudioConfigurator from './studio-configurator';
import { StudioSetupProvider } from './studio-setup-provider';

const storageKey = 'monis-studio-placed-desk';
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
  vi.unstubAllGlobals();
});

async function renderCart(mode: 'visible' | 'hidden' = 'visible') {
  await act(() =>
    root.render(
      <StudioSetupProvider>
        <Activity mode={mode}>
          <StudioCart />
        </Activity>
      </StudioSetupProvider>,
    ),
  );
}

it('carries the workspace lighting into an empty cart with its own topbar controls', async () => {
  await act(() =>
    root.render(
      <StudioSetupProvider>
        <StudioConfigurator />
      </StudioSetupProvider>,
    ),
  );
  const header = host.querySelector('header')!;
  expect(header.querySelector('a')?.getAttribute('href')).toBe('/');
  const views = [...header.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')];
  expect(views.map((button) => button.textContent)).toEqual(['Room View', 'Desk View']);
  await act(() => views[1].click());
  expect(views[1].getAttribute('aria-pressed')).toBe('true');
  const more = header.querySelector<HTMLButtonElement>('[aria-label="More options"]')!;
  await act(() => more.click());
  const night = [...header.querySelectorAll('button')].find(
    (button) => button.textContent === 'Switch to night',
  )!;
  await act(() => night.click());
  expect(more.getAttribute('aria-expanded')).toBe('false');
  expect(header.querySelector('img')?.getAttribute('src')).toBe('/brand/monis-studio-night.svg');

  await renderCart();
  expect(host.querySelector('header img')?.getAttribute('src')).toBe(
    '/brand/monis-studio-night.svg',
  );
  expect(host.querySelector('header button')).toBeNull();
  expect(host.querySelector('main h2')?.textContent).toBe('Your cart is empty');
  expect(host.querySelector('main a')?.textContent).toBe('Return to studio');
  expect(host.querySelector('main button')).toBeNull();
  expect(host.querySelector('.studio-delivery-truck')).toBeNull();
});

it('confirms the selected rental and restores the editable cart on a return visit', async () => {
  const saved = JSON.stringify({ id: 'oak-sit-stand', t: 0.5 });
  localStorage.setItem(storageKey, saved);
  await renderCart();
  const header = host.querySelector('header')!;
  const [logo, back] = header.querySelectorAll('a');
  expect(logo.getAttribute('href')).toBe('/studio');
  expect(logo.querySelector('img')?.getAttribute('src')).toBe('/brand/monis-studio.svg');
  expect(header.querySelector('button')).toBeNull();
  expect(back.getAttribute('href')).toBe('/studio');
  expect(back.textContent).toBe('Back to studio');
  expect(back.lastChild).toBe(back.querySelector('svg'));

  expect(host.querySelector('aside')?.textContent).toContain('$34/wk');
  await act(() => host.querySelector<HTMLInputElement>('input[value="month"]')!.click());
  expect(host.querySelector('aside')?.textContent).toContain('$136/mo');
  const action = host.querySelector<HTMLButtonElement>('aside button')!;
  expect(action.textContent).toBe('Confirm and pay');
  expect(action.querySelector('svg')).toBeNull();
  await act(() => action.click());
  const heading = host.querySelector('h1');
  expect(heading?.textContent).toBe('Your delivery is on the way');
  expect(document.activeElement).toBe(heading);
  expect(host.querySelector('main p')?.textContent).toContain('monthly workspace rental');
  expect(host.querySelector('.studio-delivery-truck')).not.toBeNull();
  expect(host.querySelector('aside')).toBeNull();
  expect(host.querySelector('#cart-items-heading')).toBeNull();
  const design = host.querySelector('main a');
  expect(design?.textContent).toBe('Design new workspace');
  expect(design?.getAttribute('href')).toBe('/studio');
  expect(host.querySelector('header')).toBe(header);
  expect(localStorage.getItem(storageKey)).toBe(saved);

  // The App Router can hide and reuse this cart without unmounting it.
  await renderCart('hidden');
  await renderCart('visible');
  expect(host.querySelector('h1')?.textContent).toBe('Your setup cart');
  expect(host.querySelector('li h3')?.textContent).toContain('Oak Sit-Stand');
  expect(host.querySelector('aside button')?.textContent).toBe('Confirm and pay');
});
