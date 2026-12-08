import { createContext, useContext, useLayoutEffect, useRef } from 'react';
import type { CartCategory } from '@/config/studio/cart';

export const StudioLightContext = createContext<{ windowX: number; amberX: number } | null>(null);
export type Cutout = { category: CartCategory; left: number; width: number; flipped?: boolean };

const roomLights = [
  [59, 108, 130],
  [71, 57, 41],
  [214, 156, 96],
] as const;

// White preserves the original artwork under multiply. Bake that share into
// the gradient so the Night image can be displayed entirely on its own.
function lightStops(strength: number) {
  return roomLights.map((rgb) => {
    const channels = rgb.map((channel) => Math.round(255 - strength * (255 - channel)));
    return `rgb(${channels.join(' ')})`;
  });
}

const furnitureLight = lightStops(0.85);
const monitorLight = lightStops(0.28);

export function StudioCutoutShade({
  cutout: { category, left, width, flipped },
  decoded,
  src,
}: {
  cutout: Cutout;
  decoded?: HTMLImageElement | null;
  src: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lights = useContext(StudioLightContext);
  // Map the photographed lights into artwork coordinates. Mirroring happens
  // about the object's foot, so left is its visible left edge after the flip.
  const cool = lights && width > 0 ? (lights.windowX - left) / width : null;
  const warm = lights && width > 0 ? (lights.amberX - left) / width : null;
  const colors = category === 'monitor' ? monitorLight : furnitureLight;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || cool === null || warm === null || cool === warm) return;
    const useMask = () => {
      const direction = flipped ? 'left' : 'right';
      const image = `url("${decoded?.src ?? src}")`;
      const gradient = `linear-gradient(to ${direction}, ${colors[0]} ${cool * 100}%, ${colors[1]} ${(cool + warm) * 50}%, ${colors[2]} ${warm * 100}%)`;
      canvas.style.backgroundImage = `${gradient}, ${image}`;
      canvas.style.maskImage = image;
      canvas.dataset.maskFallback = '';
    };

    const paint = () => {
      const ctx = decoded?.naturalWidth && canvas.getContext('2d');
      if (!decoded || !ctx || ctx.isContextLost?.()) {
        useMask();
        return;
      }
      const w = decoded.naturalWidth;
      const h = decoded.naturalHeight;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const gradient = ctx.createLinearGradient(
        (flipped ? 1 - cool : cool) * w,
        0,
        (flipped ? 1 - warm : warm) * w,
        0,
      );
      colors.forEach((color, index) => gradient.addColorStop(index / 2, color));
      // Multiply the actual artwork into the light, then restore its alpha.
      // The canvas keeps these pixels until the source or light positions change.
      ctx.globalCompositeOperation = 'copy';
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(decoded, 0, 0, w, h);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(decoded, 0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      if (canvas.hasAttribute('data-mask-fallback')) {
        delete canvas.dataset.maskFallback;
        canvas.style.removeProperty('mask-image');
        canvas.style.removeProperty('background-image');
      }
    };
    paint();
    canvas.addEventListener('contextlost', useMask);
    canvas.addEventListener('contextrestored', paint);
    return () => {
      canvas.removeEventListener('contextlost', useMask);
      canvas.removeEventListener('contextrestored', paint);
    };
  }, [colors, cool, decoded, flipped, src, warm]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-cutout-shade={category}
      className={`pointer-events-none absolute inset-0 h-full w-full ${category === 'desk' ? 'object-cover object-top' : 'object-contain'}`}
    />
  );
}
