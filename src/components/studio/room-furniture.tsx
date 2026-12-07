import { CloseIcon } from '@/components/icons';
import type { FurnitureItem, FurniturePose } from './furniture-placement';
import { PreparedStudioImage } from './prepared-studio-image';
import { placedFurnitureImage } from './studio-images';

type GrabFurniture = (event: React.PointerEvent<HTMLElement>, item: FurnitureItem) => void;
type RemoveFurniture = (item: FurnitureItem) => void;

type PieceProps = {
  item: FurnitureItem;
  pose: FurniturePose;
  hidden?: boolean;
  preview?: 'valid' | 'invalid';
  scalePhase?: 'in' | 'out';
  flipped?: boolean;
  deskView: boolean;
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
  scalePhase,
  flipped,
  deskView,
  onGrab,
  onKeyDown,
  onRemove,
}: PieceProps) {
  return (
    <div
      aria-hidden={preview ? true : undefined}
      data-preview-scale={preview ? (scalePhase ?? 'steady') : undefined}
      className="group pointer-events-none absolute"
      style={{
        left: pose.left,
        top: pose.top,
        width: pose.width,
        height: pose.height,
        zIndex: layers[item.category],
        opacity: hidden ? 0 : preview === 'invalid' ? 0.4 : preview ? 0.92 : 1,
        transform: flipped ? 'scaleX(-1)' : undefined,
        transformOrigin: `${pose.contact.x - pose.left}px ${pose.contact.y - pose.top}px`,
      }}
    >
      <PreparedStudioImage
        {...placedFurnitureImage(item, deskView)}
        alt=""
        fill
        loading="eager"
        draggable={false}
        className="object-contain drop-shadow-[0_2px_2px_rgba(45,28,12,0.18)] group-focus-within:drop-shadow-[0_0_2px_var(--studio-accent)]"
        cutout={{
          category: item.category,
          // Mirroring around an off-center foot also moves the visible left edge.
          left: flipped ? 2 * pose.contact.x - pose.left - pose.width : pose.left,
          flipped,
        }}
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
