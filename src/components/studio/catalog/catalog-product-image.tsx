import { furnitureImage } from '@/config/studio/furniture';
import { catalogImage } from '@/config/studio/studio-images';
import type { CatalogProduct } from '@/lib/studio/catalog';
import { PreparedStudioImage } from '../scene/prepared-studio-image';

export function CatalogProductImage({ product }: { product: CatalogProduct }) {
  const furniture = 'category' in product;
  const outOfStock = !furniture && !product.available;
  return (
    <PreparedStudioImage
      {...catalogImage(furniture ? furnitureImage(product) : product.image)}
      alt=""
      fill
      loading="eager"
      draggable={false}
      className={`transition-transform duration-300 ${outOfStock ? 'object-cover opacity-[0.45]' : 'object-contain'} ${furniture ? 'p-1' : ''}`}
    />
  );
}
