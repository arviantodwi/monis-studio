// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { act, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { furnitureCatalog } from '@/config/studio/furniture';
import { placedFurnitureImage, studioImageKey, studioImages } from '@/config/studio/studio-images';
import type { PreparedStudioImages } from '@/lib/studio/preload';
import { restoreSetup } from '@/lib/studio/setup';
import { StudioImagesContext } from '@/state/studio/studio-images-context';
import { PlacedFurniture } from '../scene/placed-furniture';
import StudioConfigurator from './studio-configurator';
import { StudioLightContext } from '@/state/studio/studio-light-context';
import { StudioSetupProvider } from '../shell/studio-setup-provider';

// Supply layout measurements; exercise the real catalog, pointer handlers and saved setup.
vi.mock('@/hooks/studio/use-studio-viewport', () => ({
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
  const rail = document.querySelector('.studio-scroll')!;
  vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(new DOMRect(700, 104, 288, 440));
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

function activeCamera() {
  return room.querySelector<HTMLElement>('[data-studio-camera]:not([inert])')!;
}

function bounds(element: HTMLElement | null) {
  if (!element) return null;
  const { left, top, width, height } = element.style;
  return [left, top, width, height];
}

function trackScaleExits() {
  // happy-dom has no CSS transition clock. Let the test finish each exit independently.
  const exits: Animation[] = [];
  const getAnimations = Element.prototype.getAnimations;
  vi.spyOn(Element.prototype, 'getAnimations').mockImplementation(function (this: Element) {
    if (!this.matches('[data-preview-scale="out"]')) return getAnimations.call(this);
    const exit = Object.assign(new Animation(), { transitionProperty: 'scale' });
    exits.push(exit);
    return [exit];
  });
  return exits;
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
  const preview = bounds(activeCamera().querySelector('[data-preview-scale]'));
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
        const handle = activeCamera().querySelector<HTMLElement>(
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

it.each([
  ['desk', 'Oak Sit-Stand', 'Room View'],
  ['chair', 'Mesh Chair', 'Desk View'],
])(
  'switches the %s preview at the rail boundary and zooms only its scrolled slot on release',
  async (category, name, view) => {
    const exits = trackScaleExits();
    await chooseView(view);
    const tile = await openTile(category, name);
    const slot = tile.querySelector<HTMLElement>('[data-catalog-slot]')!;
    const original = slot.querySelector<HTMLElement>('.studio-catalog-photo')!;
    const zoom = vi.spyOn(original, 'animate');
    const slotBounds = vi
      .spyOn(slot, 'getBoundingClientRect')
      .mockReturnValue(new DOMRect(724, 180, 132, 64));
    const photo = () => document.querySelector<HTMLElement>('[data-floating-photo]');
    const cutout = () => activeCamera().querySelector<HTMLElement>('[data-preview-scale]');
    hit = room; // Even over a click-through gap, the rail owns the catalog drag.
    await act(() => pointer(tile, 'pointerdown', 750, 200));
    expect(slot.hasAttribute('data-photo-state')).toBe(false);
    await act(() => pointer(tile, 'pointermove', 700, 300));
    expect(photo()?.style.left).toBe('674px');
    expect(photo()?.style.top).toBe('280px');
    expect(photo()?.querySelector('img')?.src).toBe(tile.querySelector('img')?.src);
    expect(slot.dataset.photoState).toBe('lifted');
    expect(cutout()).toBeNull();

    await act(() => pointer(tile, 'pointermove', 699, 300));
    expect(photo()?.dataset.previewScale).toBe('out');
    expect(photo()?.style.left).toBe('674px');
    expect(cutout()?.dataset.previewScale).toBe('in');
    expect(slot.dataset.photoState).toBe('lifted');
    await act(() => exits[0].finish());
    expect(photo()).toBeNull();
    const snapped = bounds(cutout());
    await act(() => pointer(tile, 'pointermove', 842, 300));
    expect(photo()?.dataset.previewScale).toBe('in');
    expect(cutout()?.dataset.previewScale).toBe('out');
    expect(bounds(cutout())).toEqual(snapped);
    slotBounds.mockReturnValue(new DOMRect(724, 132, 132, 64));
    await act(() => {
      pointer(tile, 'pointerup', 910, 344);
      tile.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    });
    expect(photo()).toBeNull();
    expect(cutout()).toBeNull();
    await act(() => exits[1].finish());
    expect(slot.hasAttribute('data-photo-state')).toBe(false);
    expect(zoom).toHaveBeenCalledExactlyOnceWith([{ scale: '0' }, { scale: '1' }], {
      duration: 160,
      easing: 'ease-out',
    });
    // A new grab interrupts that zoom without needing a timer or an animationend.
    const running = zoom.mock.results[0].value as Animation;
    await act(() => pointer(tile, 'pointerdown', 750, 150));
    expect(running.playState).toBe('finished');
    expect(localStorage.getItem(storageKey)).toBeNull();
  },
);

it('reverses an unfinished crossing and commits a quick drop without waiting for either exit', async () => {
  const exits = trackScaleExits();
  const tile = await openTile('chair', 'Mesh Chair');
  const slot = tile.querySelector<HTMLElement>('[data-catalog-slot]')!;
  vi.spyOn(slot, 'getBoundingClientRect').mockReturnValue(new DOMRect(724, 180, 132, 64));
  hit = room;
  await act(() => {
    pointer(tile, 'pointerdown', 750, 200);
    pointer(tile, 'pointermove', 650, 260);
  });
  // Even if the first move skips the rail edge, the grip freezes at (700,230).
  const card = document.querySelector<HTMLElement>('[data-floating-photo]')!;
  const object = room.querySelector<HTMLElement>('[data-preview-scale]')!;
  expect(bounds(card)).toEqual(['674px', '210px', '132px', '64px']);
  expect(card.dataset.previewScale).toBe('out');
  await act(() => pointer(tile, 'pointermove', 840, 280));
  await act(() => exits[0].finish());
  expect(card.isConnected && object.isConnected).toBe(true);
  expect(card.dataset.previewScale).toBe('in');
  expect(object.dataset.previewScale).toBe('out');
  await act(() => pointer(tile, 'pointermove', 480, 300));
  expect(card.dataset.previewScale).toBe('out');
  expect(object.dataset.previewScale).toBe('in');
  await act(() => pointer(tile, 'pointerup', 480, 300));
  expect(card.isConnected || object.isConnected).toBe(false);
  expect(slot.hasAttribute('data-photo-state')).toBe(false);
  const saved = restoreSetup(localStorage.getItem(storageKey));
  expect(saved.furniture.chair?.id).toBe('mesh-chair');
  await act(() => {
    exits[1].finish();
    exits[2].finish();
  });
  expect(restoreSetup(localStorage.getItem(storageKey))).toEqual(saved);
});

it.each(['Room View', 'Desk View'])(
  'uses only the exposed left and bottom sides of the rail for catalog drops in %s',
  async (view) => {
    await chooseView(view);
    const tile = await openTile('chair', 'Mesh Chair');
    const photo = () => document.querySelector<HTMLElement>('[data-floating-photo]');
    const cutout = () => activeCamera().querySelector('[data-preview-scale]');
    hit = room; // The backdrop really is the hit target in these gaps.
    for (const [x, y] of [
      [850, 95],
      [997, 95],
      [997, 300],
      [997, 560],
    ]) {
      await act(() => {
        pointer(tile, 'pointerdown', 820, 190);
        pointer(tile, 'pointermove', x, y);
      });
      expect(photo()?.dataset.floatingPhoto).toBe('mesh-chair');
      expect(cutout()).toBeNull();
      await act(() => pointer(tile, 'pointerup', x, y));
      expect(photo()).toBeNull();
      expect(localStorage.getItem(storageKey)).toBeNull();
    }

    await act(() => {
      pointer(tile, 'pointerdown', 820, 190);
      pointer(tile, 'pointermove', 997, 300);
      pointer(tile, 'pointermove', 699, 300);
    });
    expect(cutout()).not.toBeNull();
    // The release can jump straight from a legal preview to the top gutter.
    await act(() => pointer(tile, 'pointerup', 850, 95));
    expect(localStorage.getItem(storageKey)).toBeNull();

    const rail = document.querySelector('.studio-scroll')!;
    vi.mocked(rail.getBoundingClientRect).mockReturnValue(new DOMRect(700, 104, 288, 500));
    await act(() => {
      pointer(tile, 'pointerdown', 820, 190);
      pointer(tile, 'pointermove', 850, 603);
    });
    expect(cutout()).toBeNull();
    await act(() => pointer(tile, 'pointermove', 850, 604));
    expect(cutout()).not.toBeNull();
    await act(() => pointer(tile, 'pointermove', 997, 300));
    expect(photo()).not.toBeNull();
    expect(cutout()).toBeNull();
    await act(() => pointer(tile, 'pointerup', 850, 605));
    expect(restoreSetup(localStorage.getItem(storageKey)).furniture.chair?.id).toBe('mesh-chair');
  },
);

it('restores immediately for Escape or reduced motion and uses the final pointer position for a drop', async () => {
  const tile = await openTile('chair', 'Mesh Chair');
  const slot = tile.querySelector<HTMLElement>('[data-catalog-slot]')!;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const animate = vi.spyOn(Element.prototype, 'animate');
  vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
  vi.spyOn(window, 'matchMedia').mockReturnValue(media);
  hit = room;

  for (const end of ['escape', 'return', 'place']) {
    await act(() => {
      pointer(tile, 'pointerdown', 850, 200);
      pointer(tile, 'pointermove', 870, 220);
    });
    expect(slot.dataset.photoState).toBe('lifted');
    await act(() => pointer(tile, 'pointermove', 550, 220));
    expect(document.querySelector('[data-floating-photo]')).toBeNull();
    await act(() => pointer(tile, 'pointermove', 870, 220));
    expect(room.querySelector('[data-preview-scale]')).toBeNull();
    await act(() => {
      if (end === 'escape') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      else pointer(tile, 'pointerup', end === 'return' ? 871 : 550, 220);
      tile.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    });
    expect(slot.hasAttribute('data-photo-state')).toBe(false);
    expect(document.querySelector('[data-floating-photo]')).toBeNull();
    expect(restoreSetup(localStorage.getItem(storageKey)).furniture.chair?.id).toBe(
      end === 'place' ? 'mesh-chair' : undefined,
    );
  }
  expect(animate).not.toHaveBeenCalled();
});

it('reserves hint space only in an expanded category and enables its accessories after placing a desk', async () => {
  const hint = (id: string) =>
    document.querySelector(`#${id}-category .studio-catalog-hint`)?.textContent;
  const requirement = 'Place desk on the room first to use these items';
  const accessories = [
    ['monitor', 'Curved Monitor'],
    ['lamp', 'Desk Lamp'],
  ];
  for (const [id, name] of accessories) {
    expect(hint(id)).toBeUndefined();
    expect((await openTile(id, name)).disabled).toBe(true);
    expect(hint(id)).toBe(requirement);
  }
  const desk = await openTile('desk', 'Oak Sit-Stand');
  await act(() => desk.click());
  for (const [id, name] of accessories) {
    expect((await openTile(id, name)).disabled).toBe(false);
    expect(hint(id)).toBe('Click or drag item to place it on the room');
  }
  await act(() =>
    room.querySelector<HTMLButtonElement>('[aria-label="Remove Oak Sit-Stand"]')!.click(),
  );
  expect(hint('monitor')).toBeUndefined();
  expect(hint('lamp')).toBe(requirement);
});

it('keeps the grabbed chair beside the same desk corner after switching views and reloading', async () => {
  const desk = await openTile('desk', 'Oak Sit-Stand');
  await act(() => desk.click());
  const deskBounds = activeCamera().querySelector<HTMLElement>('[aria-label="Move Oak Sit-Stand"]')!
    .parentElement!.style;
  expect(parseFloat(deskBounds.left) + parseFloat(deskBounds.width)).toBeCloseTo(664);
  const seat = await openTile('chair', 'Mesh Chair');
  await act(() => seat.click());
  for (const [pointerX, expectedRoomX] of [
    // The ottoman limits caster clearance at the left corner.
    [74.1, 314.6],
    [605.4, 552.7],
  ]) {
    await chooseView('Desk View');
    const handle = activeCamera().querySelector<HTMLElement>('[data-furniture-handle="chair"]')!;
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
    const chair = activeCamera().querySelector<HTMLElement>(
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
      bounds(
        activeCamera().querySelector<HTMLElement>('[data-furniture-handle="chair"]')!.parentElement,
      ),
    ).toEqual(before);
    expect(localStorage.getItem(storageKey)).toBe(saved);
  }
});

function preparedImages(width = 640) {
  const images = new Map<string, HTMLImageElement>();
  for (const [key, image] of studioImages) {
    const decoded = new Image();
    decoded.src = `/_next/image?url=${encodeURIComponent(image.src)}&w=${width}&q=75`;
    Object.defineProperties(decoded, {
      naturalWidth: { value: width },
      naturalHeight: { value: width / 2 },
    });
    images.set(key, decoded);
  }
  return images;
}

function trackShading() {
  const drawImage = vi.fn(function (this: CanvasRenderingContext2D, _image: HTMLImageElement) {
    return this.globalCompositeOperation;
  });
  const gradient = { addColorStop: vi.fn() };
  const createLinearGradient = vi
    .fn<(x0: number, y0: number, x1: number, y1: number) => typeof gradient>()
    .mockReturnValue(gradient);
  const context = {
    drawImage,
    createLinearGradient,
    fillRect: vi.fn(),
    isContextLost: () => false,
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  return { drawImage, createLinearGradient, gradient };
}

it('keeps daylight out of Room View desk and chair replacements after switching to Night', async () => {
  const { drawImage } = trackShading();
  const images = preparedImages();
  await mountStudio(1, images);
  const style = document.body.appendChild(document.createElement('style'));
  style.textContent = readFileSync('src/app/globals.css', 'utf8');

  async function select(category: string, name: string) {
    const tile = await openTile(category, name);
    await act(() => tile.click());
  }
  const shade = (category: string) =>
    activeCamera().querySelector<HTMLCanvasElement>(`[data-cutout-shade="${category}"]`)!;
  await select('desk', 'Oak Sit-Stand');
  await select('chair', 'Mesh Chair');
  const slots = { desk: shade('desk'), chair: shade('chair') };
  const lightSwitch = activeCamera().querySelector<HTMLButtonElement>('[role="switch"]')!;
  expect(lightSwitch.getAttribute('aria-checked')).toBe('false');
  await act(() => lightSwitch.click());

  for (const [category, name, path] of [
    ['desk', 'Chalk Sit-Stand', '/studio/desks/placed-chalk.png'],
    ['chair', 'Upholstered Chair', '/studio/furniture/upholstered-chair.png'],
    ['desk', 'Oak Sit-Stand', '/studio/desks/placed-oak.png'],
    ['chair', 'Mesh Chair', '/studio/furniture/mesh-chair.png'],
  ] as const) {
    drawImage.mockClear();
    await select(category, name);
    const canvas = shade(category);
    const day = canvas.previousElementSibling as HTMLImageElement;
    const source = new URL(new URL(day.src).searchParams.get('url')!, day.src);
    expect(source.pathname).toBe(path);
    expect(getComputedStyle(day).opacity).toBe('0');
    // happy-dom resolves the custom property but leaves calc() unevaluated.
    expect(getComputedStyle(canvas).opacity).toMatch(/^(1|calc\(1 - 0\))$/);
    expect(canvas).toBe(slots[category]);
    expect(drawImage.mock.calls.some(([source]) => source.src === day.src)).toBe(true);
  }

  // Hold the scene partway through its fade while a preview becomes a placed chair.
  room.style.setProperty('--studio-daylight', '0.4');
  const tile = await openTile('chair', 'Upholstered Chair');
  hit = room;
  await act(() => {
    pointer(tile, 'pointerdown', 820, 190);
    pointer(tile, 'pointermove', 550, 630);
  });
  const preview = activeCamera().querySelector('[data-preview-scale] img')!;
  expect(getComputedStyle(preview).opacity).toBe('0.4');
  await act(() => pointer(tile, 'pointerup', 550, 630));
  expect(getComputedStyle(shade('chair').previousElementSibling!).opacity).toBe('0.4');
  room.style.removeProperty('--studio-daylight');
  await act(() => lightSwitch.click());
  for (const canvas of Object.values(slots)) {
    expect(getComputedStyle(canvas.previousElementSibling!).opacity).toBe('1');
  }
});

it('keeps both backdrops, original cutouts and finished Night pixels through rapid camera switches after a drag', async () => {
  const { drawImage } = trackShading();
  const images = preparedImages();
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
  const artwork = () => [...room.querySelectorAll('img, canvas')];
  const originals = artwork();
  for (const camera of room.querySelectorAll('[data-studio-camera]')) {
    const shades = [...camera.querySelectorAll('canvas')];
    expect(shades.map((shade) => shade.dataset.cutoutShade).sort()).toEqual([
      'chair',
      'desk',
      'lamp',
      'monitor',
    ]);
    for (const canvas of shades) {
      expect([canvas.width, canvas.height]).toEqual([640, 320]);
      const original = canvas.previousElementSibling as HTMLImageElement;
      expect(original.srcset).toBe('');
      expect(drawImage.mock.calls.some(([source]) => source.src === original.src)).toBe(true);
    }
  }
  expect(document.querySelector('.studio-catalog-tile canvas')).toBeNull();
  drawImage.mockClear();
  const lightSwitch = activeCamera().querySelector<HTMLButtonElement>('[role="switch"]')!;
  await act(() => lightSwitch.click());
  expect(drawImage).not.toHaveBeenCalled();
  const chair = activeCamera().querySelector<HTMLElement>('[data-furniture-handle="chair"]')!;
  await act(() => {
    pointer(chair, 'pointerdown', 410, 640);
    pointer(chair, 'pointermove', 470, 630);
  });
  const preview = activeCamera().querySelector<HTMLImageElement>('[data-preview-scale] img')!;
  expect(preview.src).toBe(chair.parentElement!.querySelector('img')!.src);
  expect(preview.srcset).toBe('');
  const previewShade = preview.nextElementSibling as HTMLCanvasElement;
  expect(previewShade.dataset.cutoutShade).toBe('chair');
  expect(previewShade.width).toBe(640);
  expect(drawImage.mock.calls.some(([source]) => source.src === preview.src)).toBe(true);
  await act(() => pointer(chair, 'pointerup', 470, 630));
  const saved = localStorage.getItem(storageKey);
  drawImage.mockClear();
  for (const camera of ['desk', 'room', 'desk']) {
    await chooseView(camera === 'desk' ? 'Desk View' : 'Room View');
    expect(activeCamera().dataset.studioCamera).toBe(camera);
    expect(activeCamera().classList.contains('invisible')).toBe(false);
    const photo = activeCamera().querySelector('img')!;
    expect(new URL(photo.src).searchParams.get('url')).toBe(
      camera === 'desk' ? '/studio/deskview/plaster-day.webp' : '/studio/room-day.webp',
    );
    expect(artwork().every((node, index) => node === originals[index])).toBe(true);
    expect(artwork()).toHaveLength(originals.length);
    expect(drawImage).not.toHaveBeenCalled();
  }
  expect(localStorage.getItem(storageKey)).toBe(saved);
});

it('repaints the same lamp canvas on a flip, a room-light shift and a resolution upgrade', async () => {
  const { createLinearGradient, drawImage, gradient } = trackShading();
  const item = furnitureCatalog.find((piece) => piece.category === 'lamp')!;
  const pose = {
    left: 100,
    top: 20,
    width: 90,
    height: 130,
    contact: { x: 170, y: 145 },
    position: { x: 0.5, y: 0.5 },
  };
  const images = preparedImages(900);
  async function renderLamp(flipped: boolean, windowX: number, artwork = images) {
    await act(() =>
      root.render(
        <StudioImagesContext.Provider value={artwork}>
          <StudioLightContext.Provider value={{ windowX, amberX: 190 }}>
            <PlacedFurniture item={item} pose={pose} flipped={flipped} deskView={false} />
          </StudioLightContext.Provider>
        </StudioImagesContext.Provider>,
      ),
    );
    return document.querySelector<HTMLCanvasElement>('[data-cutout-shade="lamp"]')!;
  }
  const original = await renderLamp(false, 100);
  expect(createLinearGradient).toHaveBeenLastCalledWith(0, 0, 900, 0);
  expect(gradient.addColorStop.mock.calls).toEqual([
    [0, 'rgb(88 130 149)'],
    [0.5, 'rgb(99 87 73)'],
    [1, 'rgb(220 171 120)'],
  ]);
  expect(drawImage.mock.results.map(({ value }) => value)).toEqual(['multiply', 'destination-in']);
  // The right edge at x=190 reflects to x=150 about the foot at x=170.
  expect(await renderLamp(true, 100)).toBe(original);
  expect(createLinearGradient.mock.lastCall![0]).toBeCloseTo(1400);
  expect(createLinearGradient.mock.lastCall![2]).toBeCloseTo(500);
  await renderLamp(true, 145);
  expect(createLinearGradient.mock.lastCall![0]).toBeCloseTo(950);
  const upgraded = preparedImages(1800);
  expect(await renderLamp(true, 145, upgraded)).toBe(original);
  expect(original.width).toBe(1800);
  expect(createLinearGradient.mock.lastCall![0]).toBeCloseTo(1900);
  const source = upgraded.get(studioImageKey(placedFurnitureImage(item, false)))!;
  expect((original.previousElementSibling as HTMLImageElement).src).toBe(source.src);
  original.dispatchEvent(new Event('contextlost'));
  expect(original.style.maskImage).toContain(source.src);
  expect(original.style.backgroundImage).toContain(source.src);
  expect(original.style.backgroundImage).toContain('linear-gradient(to left');
  drawImage.mockClear();
  original.dispatchEvent(new Event('contextrestored'));
  expect(drawImage).toHaveBeenCalledTimes(2);
  expect(original.hasAttribute('data-mask-fallback')).toBe(false);
  expect(original.style.backgroundImage).toBe('');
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
  const handle = activeCamera().querySelector<HTMLElement>('[data-furniture-handle="chair"]')!;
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
