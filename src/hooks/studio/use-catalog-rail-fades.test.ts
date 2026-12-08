// @vitest-environment happy-dom
import { createElement, useRef } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { useCatalogRailFades } from './use-catalog-rail-fades';

function Probe() {
  const railRef = useRef<HTMLDivElement>(null);
  const { contentRef } = useCatalogRailFades(railRef);
  return createElement(
    'div',
    { ref: railRef, 'data-rail': '' },
    createElement('div', { ref: contentRef, 'data-content': '' }, 'Catalog'),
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
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('marks only the edges hidden behind scrollable catalog content', async () => {
  await act(() => root.render(createElement(Probe)));
  const rail = host.querySelector<HTMLElement>('[data-rail]')!;
  const metrics = { scrollTop: 0, scrollHeight: 300, clientHeight: 100 };
  Object.defineProperties(rail, {
    scrollTop: { get: () => metrics.scrollTop, configurable: true },
    scrollHeight: { get: () => metrics.scrollHeight, configurable: true },
    clientHeight: { get: () => metrics.clientHeight, configurable: true },
  });

  await act(() => rail.dispatchEvent(new Event('scroll')));
  expect(rail.hasAttribute('data-fade-top')).toBe(false);
  expect(rail.hasAttribute('data-fade-bottom')).toBe(true);

  metrics.scrollTop = 50;
  await act(() => rail.dispatchEvent(new Event('scroll')));
  expect(rail.hasAttribute('data-fade-top')).toBe(true);
  expect(rail.hasAttribute('data-fade-bottom')).toBe(true);

  metrics.scrollTop = 200;
  await act(() => rail.dispatchEvent(new Event('scroll')));
  expect(rail.hasAttribute('data-fade-top')).toBe(true);
  expect(rail.hasAttribute('data-fade-bottom')).toBe(false);

  metrics.scrollTop = 0;
  metrics.scrollHeight = 100;
  await act(() => rail.dispatchEvent(new Event('scroll')));
  expect(rail.hasAttribute('data-fade-top')).toBe(false);
  expect(rail.hasAttribute('data-fade-bottom')).toBe(false);
});
