import Image from 'next/image';
import type { RefObject } from 'react';
import { cartCategoryLabels } from '@/config/studio/cart';
import type { RentalPeriod } from '@/config/studio/rental';
import { formatRent, type CartItem } from '@/lib/studio/setup';

export function CartItemRow({
  item,
  period,
  suffix,
  dependents,
  confirmOpen,
  removeButtonRef,
  onRequestRemove,
  onConfirmRemove,
  onCancelRemove,
}: {
  item: CartItem;
  period: RentalPeriod;
  suffix: string;
  dependents: CartItem[];
  confirmOpen: boolean;
  removeButtonRef?: RefObject<HTMLButtonElement | null>;
  onRequestRemove: () => void;
  onConfirmRemove: () => void;
  onCancelRemove: () => void;
}) {
  const needsConfirmation = item.category === 'desk' && dependents.length > 0;
  return (
    <li className="py-4">
      <div className="flex items-center gap-4">
        <div className="relative size-[68px] shrink-0 rounded-xl bg-white">
          <Image src={item.image} alt="" fill sizes="68px" className="object-contain p-2" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="mb-0.5 text-xs text-studio-soft">{cartCategoryLabels[item.category]}</p>
          <h3 className="font-semibold">{item.name}</h3>
          <p className="mt-0.5 text-xs text-studio-soft">Qty 1</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-semibold tabular-nums">
            {formatRent(item.weeklyCents, period)}
            <span className="text-xs font-normal text-studio-soft">{suffix}</span>
          </p>
          <button
            type="button"
            ref={needsConfirmation ? removeButtonRef : undefined}
            aria-label={`Remove ${item.name}`}
            aria-expanded={needsConfirmation ? confirmOpen : undefined}
            onClick={onRequestRemove}
            className="mt-1 rounded-sm text-xs text-studio-soft underline underline-offset-4 hover:text-studio-ink focus-visible:outline-2"
          >
            Remove
          </button>
        </div>
      </div>
      {needsConfirmation && confirmOpen && (
        <div className="mt-3 rounded-xl border border-studio-width-border bg-studio-page px-4 py-3">
          <p className="text-sm">
            Removing {item.name} also removes {dependents.map((entry) => entry.name).join(' and ')}{' '}
            from your setup.
          </p>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={onCancelRemove}
              className="rounded-sm px-1 py-1 text-xs font-semibold focus-visible:outline-2"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirmRemove}
              className="rounded-lg bg-studio-primary px-3 py-1.5 text-xs font-semibold text-studio-primary-ink focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Remove these items
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
