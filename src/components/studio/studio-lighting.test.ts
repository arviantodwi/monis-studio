import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vite-plus/test';
import type { RoomSize, Theme } from './desk-placement';
import { furnitureCatalog } from './furniture-placement';
import { PlacedFurniture } from './room-furniture';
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
    workspaceKey: 0,
    resetAfterCheckout: vi.fn(),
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

it('keeps the amber end of the shade on the room’s right when the lamp mirrors about its foot', () => {
  const lamp = furnitureCatalog.find((item) => item.category === 'lamp')!;
  const pose = {
    left: 100,
    top: 20,
    width: 90,
    height: 130,
    contact: { x: 170, y: 145 },
    position: { x: 0.5, y: 0.5 },
  };
  for (const flipped of [false, true]) {
    const html = renderToStaticMarkup(
      createElement(PlacedFurniture, {
        item: lamp,
        pose,
        flipped,
        deskView: false,
      }),
    );
    const shade = html.match(/<span\b[^>]*data-cutout-shade="lamp"[^>]*>/)?.[0];
    // The right edge at x=190 reflects to x=150 around the contact at x=170.
    expect(shade).toContain(`--studio-cutout-left:${flipped ? 150 : 100}px`);
    expect(shade).toContain(`--studio-light-direction:to ${flipped ? 'left' : 'right'}`);
  }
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
