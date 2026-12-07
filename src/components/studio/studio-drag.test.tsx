// @vitest-environment happy-dom
import { act, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { StudioImagesContext } from './prepared-studio-image';
import StudioConfigurator from './studio-configurator';
import { studioImages } from './studio-images';
import type { PreparedStudioImages } from './studio-preload';
import { restoreSetup } from './studio-setup';
import { StudioSetupProvider } from './studio-setup-provider';

// Supply layout measurements; exercise the real catalog, pointer handlers and saved setup.
vi.mock('./use-studio-viewport', () => ({
  useStudioViewport: () => ({
    roomRef: useRef(null),
    controlsRef: useRef(null),
    catalogRef: useRef(null),
    viewport: {
      room: { width: 984, height: 660 },
      stage: { left: 16, top: 110, width: 648, height: 550 },
      wide: true,
    },
  }),
}));

let root: Root;
let room: HTMLElement;
let hit: Element | null;
const storageKey = 'monis-studio-placed-desk';

async function mountStudio(key = 0, images: PreparedStudioImages | null = null) {
  await act(() => {
    root.render(
      <StudioSetupProvider key={key}>
        <StudioImagesContext.Provider value={images}>
          <StudioConfigurator />
        </StudioImagesContext.Provider>
      </StudioSetupProvider>,
    );
  });
  room = document.querySelector('[data-studio-view]')!;
  vi.spyOn(room, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 88, 984, 660));
}

beforeEach(async () => {
  localStorage.clear();
  hit = null;
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(document, 'elementFromPoint').mockImplementation(() => hit);
  root = createRoot(document.body.appendChild(document.createElement('div')));
  await mountStudio();
});

afterEach(async () => {
  await act(() => root.unmount());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function openTile(category: string, product: string) {
  const header = document.getElementById(`${category}-category`)!;
  if (header.getAttribute('aria-expanded') !== 'true') await act(() => header.click());
  return [...document.querySelectorAll<HTMLButtonElement>(`#${category}-options button`)].find(
    (button) => button.textContent.includes(product),
  )!;
}

async function chooseView(name: string) {
  const button = [...document.querySelectorAll<HTMLButtonElement>('header button')].find(
    (b) => b.textContent === name,
  )!;
  await act(() => button.click());
}

function bounds(element: HTMLElement | null) {
  if (!element) return null;
  const { left, top, width, height } = element.style;
  return [left, top, width, height];
}

function pointer(
  target: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup',
  clientX: number,
  clientY: number,
) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      isPrimary: true,
      pointerType: 'mouse',
      pointerId: 1,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      clientX,
      clientY,
    }),
  );
}

async function drag(
  tile: HTMLButtonElement,
  from: Element,
  clientX: number,
  releaseOver: Element | null,
) {
  // This point is over the wall, above the floor, desktop and close-up stage.
  const clientY = 145;
  hit = room;
  await act(() => {
    pointer(from, 'pointerdown', 850, 200);
    pointer(tile, 'pointermove', clientX, clientY);
  });
  const preview = bounds(room.querySelector('div[aria-hidden="true"][style]'));
  hit = releaseOver;
  await act(() => {
    pointer(tile, 'pointerup', clientX, clientY);
    tile.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  });
  return preview;
}

it.each(['room', 'desk'])(
  'places the preview on repeated catalog drags in %s view',
  async (view) => {
    if (view === 'desk') await chooseView('Desk View');
    for (const [category, name] of [
      ['desk', 'Oak Sit-Stand'],
      ['chair', 'Mesh Chair'],
      ['monitor', 'Curved Monitor'],
      ['lamp', 'Desk Lamp'],
    ]) {
      const tile = await openTile(category, name);
      const label = [...tile.querySelectorAll('span')].find((span) => span.textContent === name)!;
      for (const [from, x] of [
        [tile.querySelector('img')!, 390],
        [label, 550],
      ] as const) {
        const preview = await drag(tile, from, x, room);
        const handle = room.querySelector<HTMLElement>(
          `[aria-label="Move ${name}"], [role="group"][aria-label="${name}"]`,
        );
        expect(preview, name).not.toBeNull();
        expect(bounds(handle?.parentElement ?? null), name).toEqual(preview);
      }
    }
    const saved = restoreSetup(localStorage.getItem(storageKey));
    expect(saved.desk?.id).toBe('oak-sit-stand');
    expect(Object.keys(saved.furniture).sort()).toEqual(['chair', 'lamp', 'monitor']);
  },
);

it('keeps the grabbed chair beside the same desk corner after switching views and reloading', async () => {
  const desk = await openTile('desk', 'Oak Sit-Stand');
  await act(() => desk.click());
  const seat = await openTile('chair', 'Mesh Chair');
  await act(() => seat.click());
  for (const [pointerX, expectedRoomX] of [
    [74.1, 392.8],
    [605.4, 601.9],
  ]) {
    await chooseView('Desk View');
    const handle = room.querySelector<HTMLElement>('[data-furniture-handle="chair"]')!;
    const { left, width, top } = handle.parentElement!.style;
    const rect = room.getBoundingClientRect();
    const startX = rect.left + parseFloat(left) + parseFloat(width) / 2 + 18;
    // Grab 18px to the right of the backrest center, then drag that center to the corner.
    const endX = rect.left + pointerX + 18;
    const y = rect.top + parseFloat(top) + 20;
    await act(() => {
      pointer(handle, 'pointerdown', startX, y);
      pointer(handle, 'pointermove', endX, y);
      pointer(handle, 'pointerup', endX, y);
    });
    const saved = localStorage.getItem(storageKey);
    await chooseView('Room View');
    const chair = room.querySelector<HTMLElement>(
      '[data-furniture-handle="chair"]',
    )!.parentElement!;
    expect(parseFloat(chair.style.left) + parseFloat(chair.style.width) / 2).toBeCloseTo(
      expectedRoomX,
      0,
    );
    const before = bounds(chair);
    // A new provider restores the setup from localStorage, starting in Room View.
    await mountStudio(pointerX);
    expect(
      bounds(room.querySelector<HTMLElement>('[data-furniture-handle="chair"]')!.parentElement),
    ).toEqual(before);
    expect(localStorage.getItem(storageKey)).toBe(saved);
  }
});

it('uses the prepared cutouts for a drag preview and switches artwork with the camera', async () => {
  const images = new Map<string, HTMLImageElement>();
  for (const [key, image] of studioImages) {
    const decoded = new Image();
    decoded.src = `/_next/image?url=${encodeURIComponent(image.src)}&w=640&q=75`;
    images.set(key, decoded);
  }
  await mountStudio(1, images);
  for (const [category, name] of [
    ['desk', 'Oak Sit-Stand'],
    ['chair', 'Mesh Chair'],
    ['monitor', 'Curved Monitor'],
    ['lamp', 'Desk Lamp'],
  ]) {
    const tile = await openTile(category, name);
    await act(() => tile.click());
  }
  const roomImages = [...room.querySelectorAll('img')];
  const chair = room.querySelector<HTMLElement>('[data-furniture-handle="chair"]')!;
  await act(() => {
    pointer(chair, 'pointerdown', 410, 640);
    pointer(chair, 'pointermove', 470, 630);
  });
  const preview = room.querySelector<HTMLImageElement>('[aria-hidden="true"][style] img')!;
  expect(preview.src).toBe(chair.parentElement!.querySelector('img')!.src);
  expect(preview.srcset).toBe('');
  await act(() => pointer(chair, 'pointerup', 470, 630));
  const saved = localStorage.getItem(storageKey);
  await chooseView('Desk View');
  const deskImages = [...room.querySelectorAll('img')];
  expect(deskImages.map((image) => new URL(image.src).searchParams.get('url')).sort()).toEqual([
    '/studio/deskview/curved-monitor.png',
    '/studio/deskview/mesh-chair.png',
    '/studio/deskview/oak.png',
    '/studio/deskview/plaster-day.webp',
    '/studio/deskview/plaster-night-aligned.webp',
    '/studio/furniture/desk-lamp.png',
  ]);
  expect(deskImages.every((image) => !image.srcset)).toBe(true);
  const lamp = room
    .querySelector('[data-furniture-handle="lamp"]')!
    .parentElement!.querySelector('img');
  expect(deskImages.filter((image) => roomImages.includes(image))).toEqual([lamp]);
  expect(localStorage.getItem(storageKey)).toBe(saved);
});

it('cancels when released back on a tile, on a room control, or outside the workspace', async () => {
  const tile = await openTile('chair', 'Mesh Chair');
  const control = room.querySelector('[data-room-control]')!;
  for (const target of [tile, control, null]) {
    await drag(tile, tile.querySelector('img')!, 410, target);
    expect(localStorage.getItem(storageKey)).toBeNull();
  }
  expect((await openTile('monitor', 'Curved Monitor')).disabled).toBe(true);
});

it('keeps a chair parked beyond the desk when its backrest does not move sideways', async () => {
  const desk = await openTile('desk', 'Oak Sit-Stand');
  await act(() => desk.click());
  const seat = await openTile('chair', 'Mesh Chair');
  await drag(seat, seat.querySelector('img')!, 30, room);
  const parked = restoreSetup(localStorage.getItem(storageKey)).furniture.chair!;
  await chooseView('Desk View');
  const handle = room.querySelector<HTMLElement>('[data-furniture-handle="chair"]')!;
  await act(() => {
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    pointer(handle, 'pointerdown', 145, 625);
    pointer(handle, 'pointermove', 145, 650);
    pointer(handle, 'pointerup', 145, 650);
  });
  await chooseView('Room View');
  const restored = restoreSetup(localStorage.getItem(storageKey)).furniture.chair!;
  expect(restored.x).toBeCloseTo(parked.x, 10);
  expect(restored.y).toBeCloseTo(parked.y, 10);
});
