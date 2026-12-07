import type { Point } from './desk-placement';
import { CatalogProductImage, type CatalogProduct } from './studio-catalog';

const restoreAnimationId = 'studio-photo-restore';

export function containsPoint(rect: DOMRect, { x, y }: Point) {
  return x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;
}

// Pointer events can skip over the edge entirely on a fast drag.
export function railExitPoint(from: Point, to: Point, rail: DOMRect): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const tx = dx === 0 ? Infinity : ((dx > 0 ? rail.right : rail.left) - from.x) / dx;
  const ty = dy === 0 ? Infinity : ((dy > 0 ? rail.bottom : rail.top) - from.y) / dy;
  const t = Math.max(0, Math.min(tx, ty, 1));
  return { x: from.x + t * dx, y: from.y + t * dy };
}

export function grabCatalogPhoto(tile: HTMLElement, product: CatalogProduct, point: Point) {
  const slot = tile.querySelector<HTMLElement>('[data-catalog-slot]')!;
  const photo = slot.querySelector<HTMLElement>('.studio-catalog-photo')!;
  photo
    .getAnimations()
    .find((animation) => animation.id === restoreAnimationId && animation.playState === 'running')
    ?.finish();
  const rect = slot.getBoundingClientRect();
  // Preserve the grip on the photo; a grab from its text picks it up by the center.
  const grip = containsPoint(rect, point)
    ? { x: point.x - rect.left, y: point.y - rect.top }
    : { x: rect.width / 2, y: rect.height / 2 };
  return { photo, product, width: rect.width, height: rect.height, grip };
}

export type CatalogPhotoPreview = {
  kind: 'photo';
  grab: ReturnType<typeof grabCatalogPhoto>;
  point: Point;
};

export function restoreCatalogPhoto({ photo }: CatalogPhotoPreview['grab']) {
  if (!photo.isConnected || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const zoom = photo.animate([{ scale: '0' }, { scale: '1' }], {
    duration: 160,
    easing: 'ease-out',
  });
  zoom.id = restoreAnimationId;
}

export function FloatingCatalogPhoto({
  preview: { grab, point },
  scalePhase,
}: {
  preview: CatalogPhotoPreview;
  scalePhase?: 'in' | 'out';
}) {
  return (
    <div
      aria-hidden="true"
      data-floating-photo={grab.product.id}
      data-preview-scale={scalePhase ?? 'steady'}
      className="pointer-events-none fixed z-50 overflow-hidden rounded-[12px] bg-white shadow-lg select-none"
      style={{
        left: point.x - grab.grip.x,
        top: point.y - grab.grip.y,
        width: grab.width,
        height: grab.height,
        transformOrigin: `${grab.grip.x}px ${grab.grip.y}px`,
      }}
    >
      <CatalogProductImage product={grab.product} />
    </div>
  );
}
