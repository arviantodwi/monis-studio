import type { CatalogPhotoPreview } from '@/lib/studio/drag';
import { CatalogProductImage } from './catalog-product-image';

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
