import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vite-plus/test';
import type { RoomSize, Theme } from './desk-placement';
import StudioConfigurator from './studio-configurator';
import { emptySetup, restoreSetup, serializeSetup, type StudioSetup } from './studio-setup';
import { useStudioSetup } from './studio-setup-provider';
import { useStudioViewport } from './use-studio-viewport';

vi.mock('./studio-setup-provider');
vi.mock('./use-studio-viewport');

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
  vi.mocked(useStudioSetup).mockReturnValue({
    setup,
    view,
    theme,
    hydrated: true,
    setSetup: vi.fn(),
    setTheme: vi.fn(),
    setView: vi.fn(),
  });
  const html = renderToStaticMarkup(createElement(StudioConfigurator));
  expect(html).toContain(`data-theme="${theme}"`);
  expect(html).toContain(`data-studio-view="${view}"`);
  return html;
}

function placedStyles(html: string) {
  // The four placed cutouts have positioned wrappers; the desk also shears about its rear feet.
  const bounds = [
    ...html.matchAll(/<div\b[^>]*style="(left:[^"]*;width:[^"]*;height:[^"]*)"/g),
  ].map((match) => match[1]);
  const shear = html.match(/style="(transform:matrix\([^"]+\))"/)?.[1];
  expect(bounds).toHaveLength(4);
  expect(shear).toBeDefined();
  return { bounds, shear };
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
    [{ width: 1376, height: 768 }, 'left:1146px;top:380px;width:38px;height:35px'],
    // The rightmost four pixels of the plate are cropped away.
    [{ width: 984, height: 768 }, 'left:950px;top:380px;width:34px;height:35px'],
    // At 1.5x scale the cover fit crops 252px off the top.
    [{ width: 2064, height: 900 }, 'left:1719px;top:318px;width:57px;height:52.5px'],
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
