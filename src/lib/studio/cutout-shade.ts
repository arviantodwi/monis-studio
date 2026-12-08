import type { CartCategory } from '@/config/studio/cart';
import { cutoutLightStrength, roomLights } from '@/config/studio/cutout-shade';

// White preserves the original artwork under multiply. Bake that share into
// the gradient so the Night image can be displayed entirely on its own.
export function lightStops(strength: number) {
  return roomLights.map((rgb) => {
    const channels = rgb.map((channel) => Math.round(255 - strength * (255 - channel)));
    return `rgb(${channels.join(' ')})`;
  });
}

export const furnitureLight = lightStops(cutoutLightStrength.furniture);
export const monitorLight = lightStops(cutoutLightStrength.monitor);

export function cutoutLightColors(category: CartCategory) {
  return category === 'monitor' ? monitorLight : furnitureLight;
}

export type Cutout = {
  category: CartCategory;
  left: number;
  width: number;
  flipped?: boolean;
};
