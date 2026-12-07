import Image from 'next/image';
import {
  ArmchairIcon,
  ChevronDownIcon,
  CloseIcon,
  LampDeskIcon,
  MonitorIcon,
} from '@/components/icons';
import {
  furnitureCatalog,
  type FurnitureCategory,
  type FurnitureItem,
  type FurniturePose,
  type FurnitureSelection,
} from './furniture-placement';

const categories = [
  {
    id: 'chair',
    title: 'Chair',
    subtitle: 'Quiet support, all day',
    Icon: ArmchairIcon,
    color: 'text-[var(--studio-icon-chair)]',
  },
  {
    id: 'monitor',
    title: 'Monitor',
    subtitle: 'A wide view, softly lit',
    Icon: MonitorIcon,
    color: 'text-[var(--studio-icon-monitor)]',
  },
  {
    id: 'lamp',
    title: 'Lighting',
    subtitle: 'Warm light, on demand',
    Icon: LampDeskIcon,
    color: 'text-[var(--studio-icon-lighting)]',
  },
] as const;

type GrabFurniture = (event: React.PointerEvent<HTMLElement>, item: FurnitureItem) => void;
type RemoveFurniture = (item: FurnitureItem) => void;
type CatalogProps = {
  deskView: boolean;
  hasDesk: boolean;
  selection: FurnitureSelection;
  open: FurnitureCategory | 'desk' | null;
  onToggle: (category: FurnitureCategory) => void;
  onSelect: (event: React.MouseEvent, item: FurnitureItem) => void;
  onGrab: GrabFurniture;
  onRemove: RemoveFurniture;
};

export function FurnitureCatalog({
  deskView,
  hasDesk,
  selection,
  open,
  onToggle,
  onSelect,
  onGrab,
  onRemove,
}: CatalogProps) {
  return categories.map(({ id, title, subtitle, Icon, color }) => {
    const expanded = open === id;
    const selected = furnitureCatalog.find((item) => item.id === selection[id]?.id);
    const needsDesk = id !== 'chair' && !hasDesk;
    return (
      <section
        key={id}
        className="rounded-[18px] bg-studio-surface ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset"
      >
        <button
          type="button"
          id={`${id}-category`}
          aria-expanded={expanded}
          aria-controls={`${id}-options`}
          onClick={() => onToggle(id)}
          className="flex w-full items-center gap-2.5 rounded-[18px] p-2.5 text-left focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:outline-none"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[15px]">
            <Icon className={`size-6 ${color}`} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] leading-tight font-semibold text-studio-ink">
              {title}
            </span>
            <span className="mt-0.5 block truncate text-[10px] leading-tight text-studio-muted">
              {selected?.name ?? subtitle}
            </span>
          </span>
          <ChevronDownIcon
            className={`size-[18px] shrink-0 text-studio-soft transition-transform ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
        {expanded && (
          <div id={`${id}-options`} className="studio-panel-in px-2.5 pb-2.5">
            <p className="mb-2 text-[11px] text-studio-soft">
              {needsDesk
                ? 'Place a desk first.'
                : id === 'chair'
                  ? deskView
                    ? 'Choose a chair or drag it into the foreground.'
                    : 'Choose a chair or drag it onto clear floor.'
                  : 'Choose an item or drag it onto the tabletop.'}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {furnitureCatalog
                .filter((item) => item.category === id)
                .map((item) => (
                  <button
                    key={item.id}
                    id={`${item.id}-tile`}
                    type="button"
                    disabled={needsDesk}
                    aria-pressed={item.id === selected?.id}
                    onClick={(event) => onSelect(event, item)}
                    onPointerDown={(event) => onGrab(event, item)}
                    className="group cursor-grab touch-none rounded-xl text-left select-none focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:outline-none active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span
                      className={`relative block h-16 rounded-xl bg-white ${selected?.id === item.id ? 'ring-2 ring-studio-accent' : 'group-hover:ring-1 group-hover:ring-studio-ink/15'}`}
                    >
                      <Image
                        src={`/studio/furniture/${item.id}.png`}
                        alt=""
                        fill
                        sizes="(max-width: 1023px) 50vw, 130px"
                        draggable={false}
                        className="object-contain p-1"
                      />
                    </span>
                    <span className="mt-1 block text-[12.5px] font-semibold">{item.name}</span>
                  </button>
                ))}
            </div>
            {selected && (
              <button
                type="button"
                onClick={() => onRemove(selected)}
                className="mt-2 text-[11px] text-studio-soft underline underline-offset-2"
              >
                Remove {selected.name}
              </button>
            )}
          </div>
        )}
      </section>
    );
  });
}

type PieceProps = {
  item: FurnitureItem;
  pose: FurniturePose;
  hidden?: boolean;
  preview?: 'valid' | 'invalid';
  flipped?: boolean;
  image?: string;
  dimmed?: boolean;
  onGrab?: GrabFurniture;
  onKeyDown?: (event: React.KeyboardEvent, item: FurnitureItem, pose: FurniturePose) => void;
  onRemove?: RemoveFurniture;
};

// The lamp's arm and the chairs' seat face one way in the artwork; the layer
// order keeps the lamp from hiding behind the monitor screen it stands beside.
const layers = { monitor: 11, lamp: 12, chair: 13 } as const;

export function PlacedFurniture({
  item,
  pose,
  hidden,
  preview,
  flipped,
  image = `/studio/furniture/${item.id}.png`,
  dimmed,
  onGrab,
  onKeyDown,
  onRemove,
}: PieceProps) {
  return (
    <div
      aria-hidden={preview ? true : undefined}
      className="group pointer-events-none absolute"
      style={{
        left: pose.left,
        top: pose.top,
        width: pose.width,
        height: pose.height,
        zIndex: layers[item.category],
        opacity: hidden ? 0 : preview === 'invalid' ? 0.4 : preview ? 0.92 : 1,
        transform: flipped ? 'scaleX(-1)' : undefined,
        transformOrigin: `${pose.contact.x - pose.left}px center`,
      }}
    >
      <Image
        src={image}
        alt=""
        fill
        sizes={`${Math.ceil(pose.width)}px`}
        draggable={false}
        className={`object-contain drop-shadow-[0_2px_2px_rgba(45,28,12,0.18)] group-focus-within:drop-shadow-[0_0_2px_var(--studio-accent)] ${dimmed && item.category !== 'monitor' ? 'brightness-[.77] saturate-[.87]' : ''}`}
      />
      {!preview && (
        <>
          <div
            role="group"
            tabIndex={0}
            aria-label={`Move ${item.name}`}
            aria-describedby="studio-furniture-keys"
            onPointerDown={(event) => onGrab?.(event, item)}
            onKeyDown={(event) => onKeyDown?.(event, item, pose)}
            className={`absolute inset-0 cursor-grab touch-none select-none focus-visible:ring-2 focus-visible:ring-studio-ink active:cursor-grabbing ${hidden ? '' : 'pointer-events-auto'}`}
            data-furniture-handle={item.category}
          />
          <button
            type="button"
            data-room-control=""
            aria-label={`Remove ${item.name}`}
            onClick={() => onRemove?.(item)}
            className={`absolute top-0 left-0 flex size-6 items-center justify-center rounded-full bg-white/95 text-[#111111] opacity-0 shadow-md ring-1 ring-black/10 transition-opacity group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 ${hidden ? 'invisible' : ''}`}
          >
            <CloseIcon className="size-3.5" />
          </button>
        </>
      )}
    </div>
  );
}
