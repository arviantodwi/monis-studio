import type { CartCategory } from '@/config/studio/cart';
import { catalogProductState, type CatalogProduct } from '@/lib/studio/catalog';
import { formatRent, type StudioSetup } from '@/lib/studio/setup';
import { CatalogProductImage } from './catalog-product-image';

export function CatalogTile({
  product,
  category,
  setup,
  hasDesk,
  lifted,
  onSelect,
  onGrab,
}: {
  product: CatalogProduct;
  category: CartCategory;
  setup: StudioSetup;
  hasDesk: boolean;
  lifted: boolean;
  onSelect: (event: React.MouseEvent, product: CatalogProduct) => void;
  onGrab: (event: React.PointerEvent<HTMLButtonElement>, product: CatalogProduct) => void;
}) {
  const { selected, needsDesk, outOfStock, disabled, detail } = catalogProductState(product, {
    category,
    setup,
    hasDesk,
  });
  return (
    <button
      id={`${product.id}-tile`}
      type="button"
      disabled={disabled}
      aria-pressed={disabled ? undefined : selected}
      onClick={(event) => onSelect(event, product)}
      onPointerDown={(event) => onGrab(event, product)}
      className="studio-catalog-tile group flex cursor-grab touch-none flex-col rounded-[12px] text-left select-none focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:outline-none active:cursor-grabbing disabled:cursor-not-allowed"
    >
      <span
        data-catalog-slot=""
        data-photo-state={lifted ? 'lifted' : undefined}
        className="relative block h-16 w-full rounded-[12px]"
      >
        <span
          className={`studio-catalog-photo absolute inset-0 overflow-hidden rounded-[inherit] bg-white transition-shadow duration-200 ${
            selected
              ? 'ring-2 ring-studio-accent'
              : disabled
                ? ''
                : 'group-hover:shadow-[0_4px_14px_rgba(17,17,17,0.12)] group-hover:ring-1 group-hover:ring-studio-ink/15'
          } ${needsDesk ? 'opacity-50' : ''}`}
        >
          <CatalogProductImage product={product} />
        </span>
      </span>
      <span
        className={`mt-[5px] text-[12.5px] leading-[15px] font-semibold ${disabled ? 'text-[#A6A6A6]' : 'text-studio-ink'}`}
      >
        {product.name}
      </span>
      {detail && (
        <span
          className={`text-[9.5px] leading-[13px] whitespace-nowrap ${outOfStock ? 'text-[#B0B0B0]' : 'text-studio-muted'}`}
        >
          {detail}
        </span>
      )}
      <span className="mt-[5px] flex h-[15px] items-end gap-1">
        {outOfStock && (
          <span className="text-[9px] leading-[11px] text-[#A45B40]">Out of stock</span>
        )}
        <span
          className={`text-[12.5px] leading-[15px] ${disabled ? 'font-medium text-[#BFBFBF]' : 'font-semibold text-studio-ink'}`}
        >
          {formatRent(product.weeklyCents)}/wk
        </span>
      </span>
    </button>
  );
}
