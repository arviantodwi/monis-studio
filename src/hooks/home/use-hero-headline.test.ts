// @vitest-environment happy-dom
import { createElement } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { useHeroHeadline } from './use-hero-headline';

function Probe() {
  const { slotRef, probeRef, maskRef } = useHeroHeadline();
  return createElement(
    'span',
    { ref: slotRef, 'data-slot': '' },
    createElement('span', { ref: probeRef, 'data-probe': '' }, 'Monitor'),
    createElement(
      'span',
      { ref: maskRef, 'data-mask': '' },
      createElement('span', { 'data-word': '' }, 'Chair'),
    ),
  );
}

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(window, 'matchMedia').mockReturnValue({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as MediaQueryList);
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('marks the measured baseline and holds the initial word with reduced motion', async () => {
  const animate = vi.spyOn(Element.prototype, 'animate');
  await act(() => root.render(createElement(Probe)));

  const slot = host.querySelector<HTMLElement>('[data-slot]')!;
  expect(slot.style.getPropertyValue('--hero-baseline')).toBe('0px');
  expect(host.querySelector('[data-mask]')?.textContent).toBe('Chair');
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(host.querySelector('[data-mask]')?.textContent).toBe('Chair');
  expect(animate).not.toHaveBeenCalled();
});
