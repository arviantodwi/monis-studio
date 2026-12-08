import type { Point } from '@/config/studio/desk-cutouts';
import type { CatalogProduct } from '@/lib/studio/catalog';
import { CatalogProductImage } from './studio-catalog';

const restoreAnimationId = 'studio-photo-restore';

type Bounds = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>;

function containsPoint(rect: Bounds, { x, y }: Point) {
  return x >= rect.left && x < rect.right && y >= rect.top && y < rect.bottom;
}

export function catalogDropAreas(room: Bounds, rail: Bounds, point: Point) {
  // The top and right gutters belong to the catalog. Only the exposed room
  // beside the rail or beneath its bottom edge can receive the product.
  return [
    { left: room.left, top: room.top, right: rail.left, bottom: room.bottom },
    { left: room.left, top: rail.bottom, right: rail.right, bottom: room.bottom },
  ].filter((area) => containsPoint(area, point));
}

// A fast diagonal move can enter both rectangles between pointer events.
// Freeze the outgoing photo at the first exposed edge the pointer crossed.
export function workspaceEntryPoint(from: Point, to: Point, areas: Bounds[]): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const entry = areas.map(({ left, right, top, bottom }) => {
    const tx = dx === 0 ? 0 : ((dx > 0 ? left : right) - from.x) / dx;
    const ty = dy === 0 ? 0 : ((dy > 0 ? top : bottom) - from.y) / dy;
    return Math.max(0, tx, ty);
  });
  const t = Math.min(...entry, 1);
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
