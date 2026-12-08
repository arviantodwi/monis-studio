import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider, createStore } from 'jotai';
import { expect, it, vi } from 'vite-plus/test';
import type { RoomSize } from '@/config/studio/desk-cutouts';
import type { Theme } from '@/config/studio/studio-images';
import { useStudioViewport } from '@/hooks/studio/use-studio-viewport';
import { emptySetup, restoreSetup, serializeSetup, type StudioSetup } from '@/lib/studio/setup';
import { hydratedAtom, studioSetupAtom, themeAtom, viewAtom } from '@/state/studio/atoms';
import StudioConfigurator from './studio-configurator';

vi.mock('@/hooks/studio/use-studio-viewport');

function renderStudio(room: RoomSize, setup: StudioSetup, view: 'room' | 'desk', theme: Theme) {
  vi.mocked(useStudioViewport).mockReturnValue({
    viewport: {
      room,
      wide: true,
      stage: { left: 16, top: 110, width: room.width - 336, height: room.height - 110 },
    },
    roomRef: { current: null },
    controlsRef: { current: null },
    catalogRef: { current: null },
  });
  const store = createStore();
  store.set(studioSetupAtom, setup);
  store.set(themeAtom, theme);
  store.set(viewAtom, view);
  store.set(hydratedAtom, true);
  const html = renderToStaticMarkup(
    createElement(Provider, { store }, createElement(StudioConfigurator)),
  );
  expect(html).toContain(`data-theme="${theme}"`);
  expect(html).toContain(`data-studio-view="${view}"`);
  return html;
}

function placedStyles(html: string) {
  // The four placed cutouts stay mounted for each camera, including its desk transform.
  const bounds = [
    ...html.matchAll(/<div\b[^>]*style="(left:[^"]*;width:[^"]*;height:[^"]*)"/g),
  ].map((match) => match[1]);
  const shears = [...html.matchAll(/style="(transform:matrix\([^"]+\))"/g)].map(
    (match) => match[1],
  );
  expect(bounds).toHaveLength(8);
  expect(shears).toHaveLength(2);
  return { bounds, shears };
}

it.each(['room', 'desk'] as const)(
  'keeps restored furniture fixed across a lighting toggle in %s view',
  (view) => {
    for (const room of [
      { width: 984, height: 660 },
      { width: 1376, height: 768 },
    ]) {
      for (const id of ['oak-sit-stand', 'chalk-sit-stand']) {
        for (const t of [0, 0.5, 1]) {
          const setup = restoreSetup(
            JSON.stringify({
              id,
              t,
              furniture: {
                chair: {
                  id: id === 'oak-sit-stand' ? 'mesh-chair' : 'upholstered-chair',
                  x: 0.2,
                  y: 0.97,
                },
                monitor: { id: 'curved-monitor', x: 0.32, y: 0.65 },
                lamp: { id: 'desk-lamp', x: 1, y: 0 },
              },
            }),
          );
          const saved = serializeSetup(setup);
          const day = placedStyles(renderStudio(room, setup, view, 'day'));
          expect(placedStyles(renderStudio(room, setup, view, 'night'))).toEqual(day);
          expect(serializeSetup(setup)).toBe(saved);
        }
      }
    }
  },
);

it('keeps the wall light switch on the visible part of the plate in Room View', () => {
  const switchButton = /<button\b[^>]*role="switch"[^>]*>/;
  for (const [room, bounds] of [
    [{ width: 2752, height: 1536 }, 'left:2294px;top:762px;width:72px;height:66px'],
    [{ width: 1376, height: 768 }, 'left:1147px;top:381px;width:36px;height:33px'],
    // Three display pixels of the plate are cropped away.
    [{ width: 984, height: 768 }, 'left:951px;top:381px;width:33px;height:33px'],
    // At 1.5x scale the cover fit crops 252px off the top.
    [{ width: 2064, height: 900 }, 'left:1720.5px;top:319.5px;width:54px;height:49.5px'],
  ] as const) {
    for (const theme of ['day', 'night'] as const) {
      const button = renderStudio(room, emptySetup, 'room', theme).match(switchButton)?.[0];
      expect(button).toContain(`aria-checked="${theme === 'night'}"`);
      expect(button).toContain(`style="${bounds}"`);
    }
  }
  expect(renderStudio({ width: 984, height: 950 }, emptySetup, 'room', 'day')).not.toMatch(
    switchButton,
  );
  expect(renderStudio({ width: 1376, height: 768 }, emptySetup, 'desk', 'day')).not.toMatch(
    switchButton,
  );
});

it('keeps the four editorial subtitles with a product selected in every category', () => {
  const setup: StudioSetup = {
    desk: { id: 'oak-sit-stand', t: 0.5 },
    furniture: {
      chair: { id: 'mesh-chair', x: 0.2, y: 0.97 },
      monitor: { id: 'curved-monitor', x: 0.32, y: 0.65 },
      lamp: { id: 'desk-lamp', x: 1, y: 0 },
    },
  };
  const html = renderStudio({ width: 1376, height: 768 }, setup, 'room', 'day');
  for (const subtitle of [
    'Solid oak, sits or stands',
    'Quiet support, all day',
    'A wide view, softly lit',
    'Warm light, on demand',
  ]) {
    expect(html).toContain(`>${subtitle}</span>`);
  }
});
