import type { CartCategory } from '@/config/studio/cart';
import { desks, type AvailableDesk, type Desk } from '@/config/studio/desks';
import type { FurnitureItem } from '@/config/studio/furniture';
import type { StudioSetup } from './setup';

export type CatalogProduct = Desk | FurnitureItem;

export function availableDesk(id: unknown) {
  return desks.find((desk): desk is AvailableDesk => desk.available && desk.id === id);
}

export function catalogCategoryNeedsDesk(category: CartCategory, hasDesk: boolean) {
  return (category === 'monitor' || category === 'lamp') && !hasDesk;
}

export function selectedCatalogId(category: CartCategory, setup: StudioSetup) {
  return category === 'desk' ? setup.desk?.id : setup.furniture[category]?.id;
}

export function catalogProductState(
  product: CatalogProduct,
  {
    category,
    setup,
    hasDesk,
  }: {
    category: CartCategory;
    setup: StudioSetup;
    hasDesk: boolean;
  },
) {
  const outOfStock = 'available' in product && !product.available;
  const needsDesk = catalogCategoryNeedsDesk(category, hasDesk);
  return {
    selected: selectedCatalogId(category, setup) === product.id,
    needsDesk,
    outOfStock,
    disabled: outOfStock || needsDesk,
    detail: 'spec' in product ? product.spec : needsDesk ? 'Place a desk first.' : null,
  };
}
