import Link from 'next/link';
import { useAtomValue } from 'jotai';
import { ChevronDownIcon, ShoppingBagIcon } from '@/components/icons';
import { formatRent } from '@/lib/studio/setup';
import { cartItemsAtom, hydratedAtom, weeklyTotalAtom } from '@/state/studio/atoms';

export function StudioCartPreview() {
  const items = useAtomValue(cartItemsAtom);
  const total = useAtomValue(weeklyTotalAtom);
  const hydrated = useAtomValue(hydratedAtom);

  return (
    <section
      aria-label="Setup cart"
      className="relative z-20 mx-3 mb-3 rounded-[18px] bg-studio-surface px-3 py-[11px] ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset lg:col-start-3 lg:row-start-2 lg:m-0"
    >
      <details className="group mb-2">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded-sm text-[11px] font-semibold text-studio-soft hover:text-studio-ink focus-visible:outline-2 focus-visible:outline-studio-ink [&::-webkit-details-marker]:hidden">
          <span>Items ({items.length})</span>
          <ChevronDownIcon className="w-2.5 shrink-0 rotate-180 transition-transform group-open:rotate-0" />
        </summary>
        {items.length ? (
          <ul className="mt-2 space-y-1 border-t border-studio-width-border pt-2 text-[11px] text-studio-soft">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-2">
                <span>{item.name}</span>
                <span className="shrink-0 tabular-nums">{formatRent(item.weeklyCents)}/wk</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[11px] text-studio-soft">No items added yet.</p>
        )}
      </details>
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-[11px] text-studio-soft">Rent cost</span>
          <span className="text-[21px] leading-tight font-bold whitespace-nowrap tabular-nums">
            {hydrated ? `US${formatRent(total)}` : '…'}
            <span className="text-xs font-semibold text-studio-soft">/wk</span>
          </span>
          <span className="text-[10px] text-studio-soft">incl. VAT</span>
        </div>
        <Link
          href="/studio/cart"
          className="flex h-[38px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-studio-primary px-3 text-[13px] font-semibold text-studio-primary-ink transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          <ShoppingBagIcon className="size-4" />
          Checkout setup
        </Link>
      </div>
    </section>
  );
}
