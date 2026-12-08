import Link from 'next/link';
import { ShoppingBagIcon } from '@/components/icons';
import type { CartCategory } from '@/config/studio/cart';
import type { RentalPeriod } from '@/config/studio/rental';
import { useCartContents } from '@/hooks/studio/use-studio-cart';
import type { CartItem } from '@/lib/studio/setup';
import { CartItemRow } from './cart-item-row';
import { RentalSummary } from './rental-summary';

const primaryAction =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-studio-primary px-4 text-sm font-semibold text-studio-primary-ink hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-studio-ink';

const messagePanel =
  'flex flex-col items-center justify-center rounded-[24px] border border-studio-width-border bg-studio-bar px-8 py-14 text-center';

export function CartContents({
  items,
  hydrated,
  onRemove,
  onConfirm,
}: {
  items: CartItem[];
  hydrated: boolean;
  onRemove: (category: CartCategory) => void;
  onConfirm: (period: RentalPeriod) => void;
}) {
  const {
    period,
    setPeriod,
    confirmDeskRemoval,
    update,
    heading,
    deskRemoveButton,
    total,
    suffix,
    dependents,
    itemCount,
    remove,
    requestRemove,
    cancelDeskRemoval,
  } = useCartContents({ items, onRemove });

  return (
    <>
      <div className="mb-8">
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-display text-5xl leading-tight font-medium tracking-tight"
        >
          Your setup cart
        </h1>
        <p className="mt-2 text-sm text-studio-soft">
          Review the items you’ve added to your workspace.
        </p>
      </div>
      <p role="status" className="sr-only">
        {update}
      </p>

      {!hydrated ? (
        <p role="status" className="text-sm text-studio-soft">
          Loading your setup…
        </p>
      ) : items.length === 0 ? (
        <section className={messagePanel}>
          <ShoppingBagIcon className="mb-4 size-7 text-studio-soft" />
          <h2 className="font-display text-2xl font-medium">Your cart is empty</h2>
          <p className="mt-2 mb-6 text-sm text-studio-soft">
            Add a desk or chair in the studio to start a rental.
          </p>
          <Link href="/studio" className={primaryAction}>
            Return to studio
          </Link>
        </section>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
          <section
            aria-labelledby="cart-items-heading"
            className="rounded-[24px] border border-studio-width-border bg-studio-bar px-6"
          >
            <header className="flex items-center justify-between gap-4 border-b border-studio-width-border py-4">
              <h2 id="cart-items-heading" className="text-base font-semibold">
                Rental items{' '}
                <span className="ml-1 text-xs font-normal text-studio-soft">({items.length})</span>
              </h2>
              <Link
                href="/studio"
                className="rounded-sm text-sm font-semibold text-studio-soft underline-offset-4 hover:text-studio-ink hover:underline focus-visible:outline-2"
              >
                Edit setup
              </Link>
            </header>
            <ul className="divide-y divide-studio-width-border">
              {items.map((item) => {
                const needsConfirmation = item.category === 'desk' && dependents.length > 0;
                return (
                  <CartItemRow
                    key={item.id}
                    item={item}
                    period={period}
                    suffix={suffix}
                    dependents={dependents}
                    confirmOpen={needsConfirmation && confirmDeskRemoval}
                    removeButtonRef={needsConfirmation ? deskRemoveButton : undefined}
                    onRequestRemove={() => requestRemove(item)}
                    onConfirmRemove={() => remove(item)}
                    onCancelRemove={cancelDeskRemoval}
                  />
                );
              })}
            </ul>
          </section>

          <RentalSummary
            itemCount={itemCount}
            total={total}
            period={period}
            suffix={suffix}
            onPeriodChange={setPeriod}
            onConfirm={() => onConfirm(period)}
          />
        </div>
      )}
    </>
  );
}
