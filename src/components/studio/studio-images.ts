import { availableDeskCutouts, desks } from './desk-catalog';
import type { DeskCutout, Theme } from './desk-placement';
import { deskViewImage } from './desk-view-placement';
import { furnitureCatalog, furnitureImage, type FurnitureItem } from './furniture-placement';
import photos from './room-photos.json';

export type StudioImage = { src: string; sizes: string };

export function studioImageKey({ src, sizes }: StudioImage) {
  return `${src} ${sizes}`;
}

export function backdropImage(theme: Theme, deskView: boolean): StudioImage {
  return { src: deskView ? photos[theme].wall : photos[theme].room, sizes: '100vw' };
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

// Use a stable slot per camera, so moving a piece doesn't select a new download.
export function placedDeskImage(art: DeskCutout, deskView: boolean): StudioImage {
  return deskView ? { src: art.front.image, sizes: '83vw' } : { src: art.image, sizes: '34vw' };
}

export function placedFurnitureImage(item: FurnitureItem, deskView: boolean): StudioImage {
  if (item.category === 'lamp') return { src: furnitureImage(item), sizes: '16vw' };
  if (!deskView) return { src: furnitureImage(item), sizes: '21vw' };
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
