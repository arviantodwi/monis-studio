import {
  ArmchairIcon,
  ChevronDownIcon,
  DeskIcon,
  LampDeskIcon,
  MonitorIcon,
} from '@/components/icons';
import type { CartCategory } from '@/config/studio/cart';
import { desks } from '@/config/studio/desks';
import { furnitureCatalog, furnitureImage } from '@/config/studio/furniture';
import { catalogImage } from '@/config/studio/studio-images';
import type { CatalogProduct } from '@/lib/studio/catalog';
import { formatRent, type StudioSetup } from '@/lib/studio/setup';
import { PreparedStudioImage } from './prepared-studio-image';

const categories = [
  { id: 'desk', title: 'Desk', subtitle: 'Solid oak, sits or stands', Icon: DeskIcon },
  { id: 'chair', title: 'Chair', subtitle: 'Quiet support, all day', Icon: ArmchairIcon },
  { id: 'monitor', title: 'Monitor', subtitle: 'A wide view, softly lit', Icon: MonitorIcon },
  { id: 'lamp', title: 'Lighting', subtitle: 'Warm light, on demand', Icon: LampDeskIcon },
] as const;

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

type CatalogProps = {
  setup: StudioSetup;
  hasDesk: boolean;
  open: CartCategory | null;
  liftedId?: CatalogProduct['id'];
  onToggle: (category: CartCategory) => void;
  onSelect: (event: React.MouseEvent, product: CatalogProduct) => void;
  onGrab: (event: React.PointerEvent<HTMLButtonElement>, product: CatalogProduct) => void;
};

function ProductTile({
  product,
  selected,
  needsDesk,
  lifted,
  onSelect,
  onGrab,
}: Pick<CatalogProps, 'onSelect' | 'onGrab'> & {
  product: CatalogProduct;
  selected: boolean;
  needsDesk: boolean;
  lifted: boolean;
}) {
  const outOfStock = 'available' in product && !product.available;
  const disabled = outOfStock || needsDesk;
  const detail = 'spec' in product ? product.spec : needsDesk ? 'Place a desk first.' : null;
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

export function StudioCatalog({
  setup,
  hasDesk,
  open,
  liftedId,
  onToggle,
  onSelect,
  onGrab,
}: CatalogProps) {
  return categories.map(({ id, title, subtitle, Icon }) => {
    const expanded = open === id;
    const selectedId = id === 'desk' ? setup.desk?.id : setup.furniture[id]?.id;
    const products =
      id === 'desk' ? desks : furnitureCatalog.filter((item) => item.category === id);
    const needsDesk = (id === 'monitor' || id === 'lamp') && !hasDesk;
    return (
      <section
        key={id}
        data-needs-desk={needsDesk ? '' : undefined}
        className="studio-catalog-section rounded-[18px] bg-studio-surface ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset"
      >
        <button
          type="button"
          id={`${id}-category`}
          aria-expanded={expanded}
          aria-controls={`${id}-options`}
          onClick={() => onToggle(id)}
          className="group flex w-full items-center gap-3 rounded-[18px] p-2.5 text-left text-studio-soft hover:text-studio-ink focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:outline-none"
        >
          <span className="flex size-9 shrink-0 items-center justify-center self-start text-studio-ink">
            <Icon className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base leading-tight font-semibold text-studio-ink">
              {title}
            </span>
            <span className="mt-0.5 grid text-[11px] leading-tight text-studio-muted">
              <span className="studio-catalog-subtitle [grid-area:1/1]">{subtitle}</span>
              {expanded && (
                <span className="studio-catalog-hint invisible [grid-area:1/1]">
                  {needsDesk
                    ? 'Place desk on the room first to use these items'
                    : 'Click or drag item to place it on the room'}
                </span>
              )}
            </span>
          </span>
          <ChevronDownIcon className="w-2.5 shrink-0 transition-transform group-aria-expanded:rotate-180" />
        </button>
        {expanded && (
          <div
            id={`${id}-options`}
            className="studio-panel-in grid grid-cols-2 gap-2 px-2.5 pb-2.5"
          >
            {products.map((product) => (
              <ProductTile
                key={product.id}
                product={product}
                selected={selectedId === product.id}
                needsDesk={needsDesk}
                lifted={liftedId === product.id}
                onSelect={onSelect}
                onGrab={onGrab}
              />
            ))}
          </div>
        )}
      </section>
    );
  });
}
