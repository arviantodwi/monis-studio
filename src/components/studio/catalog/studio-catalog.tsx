import {
  ArmchairIcon,
  ChevronDownIcon,
  DeskIcon,
  LampDeskIcon,
  MonitorIcon,
} from '@/components/icons';
import type { CartCategory } from '@/config/studio/cart';
import { catalogCategories } from '@/config/studio/catalog';
import { desks } from '@/config/studio/desks';
import { furnitureCatalog } from '@/config/studio/furniture';
import { catalogCategoryNeedsDesk, type CatalogProduct } from '@/lib/studio/catalog';
import type { StudioSetup } from '@/lib/studio/setup';
import { CatalogTile } from './catalog-tile';

const icons = {
  desk: DeskIcon,
  chair: ArmchairIcon,
  monitor: MonitorIcon,
  lamp: LampDeskIcon,
} as const;

type CatalogProps = {
  setup: StudioSetup;
  hasDesk: boolean;
  open: CartCategory | null;
  liftedId?: CatalogProduct['id'];
  onToggle: (category: CartCategory) => void;
  onSelect: (event: React.MouseEvent, product: CatalogProduct) => void;
  onGrab: (event: React.PointerEvent<HTMLButtonElement>, product: CatalogProduct) => void;
};

export function StudioCatalog({
  setup,
  hasDesk,
  open,
  liftedId,
  onToggle,
  onSelect,
  onGrab,
}: CatalogProps) {
  return catalogCategories.map(({ id, title, subtitle, icon }) => {
    const expanded = open === id;
    const products =
      id === 'desk' ? desks : furnitureCatalog.filter((item) => item.category === id);
    const needsDesk = catalogCategoryNeedsDesk(id, hasDesk);
    const Icon = icons[icon];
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
              <CatalogTile
                key={product.id}
                product={product}
                category={id}
                setup={setup}
                hasDesk={hasDesk}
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
