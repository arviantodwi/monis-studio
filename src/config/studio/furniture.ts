import type { Point } from './desk-cutouts';
import { cutoutSource } from './cutout-source.mjs';

export const furnitureCatalog = [
  {
    id: 'mesh-chair',
    category: 'chair',
    name: 'Mesh Chair',
    weeklyCents: 1200,
    width: 576,
    height: 894,
  },
  {
    id: 'upholstered-chair',
    category: 'chair',
    name: 'Upholstered Chair',
    weeklyCents: 1600,
    width: 596,
    height: 856,
  },
  {
    id: 'curved-monitor',
    category: 'monitor',
    name: 'Curved Monitor',
    weeklyCents: 1800,
    width: 675,
    height: 542,
    widthCm: 80,
    base: { left: 200, right: 474, top: 521, bottom: 542 },
  },
  {
    id: 'desk-lamp',
    category: 'lamp',
    name: 'Desk Lamp',
    weeklyCents: 400,
    width: 409,
    height: 592,
    // The angled monitor is taller relative to its width. This room span keeps
    // the lamp at the same 3/4 of the monitor's height as in the front photo.
    widthCm: 33.4,
    frontWidthOnDesk: 0.19,
    base: {
      left: 225,
      right: 397,
      top: 552,
      bottom: 592,
      // Outer pixels of the rounded foot in desk-lamp.png, including its
      // antialiased rim. Reflect this profile about the base center so the
      // same contact stays supported when the lamp turns toward the monitor.
      leftRim: [
        [271, 552],
        [261, 553],
        [253, 554],
        [247, 555],
        [242, 556],
        [238, 557],
        [232, 559],
        [228, 561],
        [226, 563],
        [225, 565],
        [225, 580],
        [227, 582],
        [230, 584],
        [232, 585],
        [241, 588],
        [245, 589],
        [250, 590],
        [256, 591],
        [263, 592],
      ],
    },
  },
] as const;

export type FurnitureItem = (typeof furnitureCatalog)[number];
export type TabletopItem = Exclude<FurnitureItem, { category: 'chair' }>;
export type FurnitureCategory = FurnitureItem['category'];
export type FurnitureSelection = Partial<
  Record<FurnitureCategory, Point & { id: FurnitureItem['id'] }>
>;

export function furnitureImage(item: FurnitureItem) {
  return cutoutSource(`/studio/furniture/${item.id}.png`);
}
