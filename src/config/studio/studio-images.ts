import { cutoutSource } from './cutout-source.mjs';
import type { DeskCutout } from './desk-cutouts';
import { availableDeskCutouts, desks } from './desks';
import { furnitureCatalog, furnitureImage, type FurnitureItem } from './furniture';
import photos from './room-photos.json';
import { studioCoverInsets } from './viewport';

export type Theme = 'day' | 'night';
export type StudioImage = { src: string; sizes: string };

export function studioImageKey({ src, sizes }: StudioImage) {
  return `${src} ${sizes}`;
}

// A tall crop needs the full cover-fit photo width, not just the visible width.
function coverWidth(photo: { width: number; height: number }) {
  return `max(100vw - ${studioCoverInsets.horizontal}, (100svh - ${studioCoverInsets.vertical}) * ${photo.width / photo.height})`;
}

const roomPhotoWidth = coverWidth(photos.native);
const wallPhotoWidth = coverWidth(photos.wallNative);

export function backdropImage(theme: Theme, deskView: boolean): StudioImage {
  return deskView
    ? { src: photos[theme].wall, sizes: wallPhotoWidth }
    : { src: photos[theme].room, sizes: roomPhotoWidth };
}

export function studioLogo(theme: Theme): StudioImage {
  return {
    src: theme === 'day' ? '/brand/monis-studio.svg' : '/brand/monis-studio-night.svg',
    sizes: '151px',
  };
}

export function catalogImage(src: string): StudioImage {
  return { src, sizes: '130px' };
}

export function deskViewImage(item: FurnitureItem) {
  return item.category === 'lamp'
    ? furnitureImage(item)
    : cutoutSource(`/studio/deskview/${item.id}.png`);
}

// Use a stable slot per camera, so moving a piece doesn't select a new download.
export function placedDeskImage(art: DeskCutout, deskView: boolean): StudioImage {
  return deskView
    ? { src: art.front.image, sizes: '83vw' }
    : { src: art.image, sizes: `calc(${roomPhotoWidth} * 0.34)` };
}

export function placedFurnitureImage(item: FurnitureItem, deskView: boolean): StudioImage {
  if (item.category === 'lamp')
    return { src: furnitureImage(item), sizes: `max(16vw, ${roomPhotoWidth} * 0.082)` };
  if (!deskView) return { src: furnitureImage(item), sizes: `calc(${roomPhotoWidth} * 0.21)` };
  // Only the chair back is visible in Desk View; the monitor spans up to 80/140 of the desk.
  return { src: deskViewImage(item), sizes: item.category === 'chair' ? '29vw' : '48vw' };
}

const images = [
  ...(['day', 'night'] as const).flatMap((theme) => [
    backdropImage(theme, false),
    backdropImage(theme, true),
    studioLogo(theme),
  ]),
  ...desks.map((desk) => catalogImage(desk.image)),
  ...availableDeskCutouts.flatMap((art) => [
    placedDeskImage(art, false),
    placedDeskImage(art, true),
  ]),
  ...furnitureCatalog.flatMap((item) => [
    catalogImage(furnitureImage(item)),
    placedFurnitureImage(item, false),
    placedFurnitureImage(item, true),
  ]),
];

export const studioImages = new Map(images.map((image) => [studioImageKey(image), image]));
