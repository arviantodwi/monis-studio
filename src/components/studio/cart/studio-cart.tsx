'use client';

import Link from 'next/link';
import { ArrowRightIcon, TruckIcon } from '@/components/icons';
import { rentalPeriods } from '@/config/studio/rental';
import { useStudioCart } from '@/hooks/studio/use-studio-cart';
import { StudioTopbar } from '../shell/studio-topbar';
import { CartContents } from './cart-contents';

const primaryAction =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-studio-primary px-4 text-sm font-semibold text-studio-primary-ink hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-studio-ink';

const messagePanel =
  'flex flex-col items-center justify-center rounded-[24px] border border-studio-width-border bg-studio-bar px-8 py-14 text-center';

export function StudioCart() {
  const {
    items,
    hydrated,
    theme,
    confirmedPeriod,
    confirmationHeading,
    confirmRental,
    removeItem,
  } = useStudioCart();

  return (
    <div
      data-theme={theme}
      className="studio-theme flex min-h-svh flex-col bg-studio-page text-studio-ink"
    >
      <div className="px-3 pt-3 sm:px-4 sm:pt-4 lg:px-5 lg:pt-5">
        <StudioTopbar theme={theme} logoHref="/studio">
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-studio-soft hover:text-studio-ink focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Back to studio
            <ArrowRightIcon className="size-3" />
          </Link>
        </StudioTopbar>
      </div>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-8 pt-12 pb-16">
        {confirmedPeriod ? (
          <section className={`${messagePanel} flex-1`} aria-labelledby="delivery-heading">
            <div
              aria-hidden="true"
              className="mb-5 flex w-28 justify-center border-b-2 border-dashed border-studio-muted/50 pb-0.5"
            >
              <TruckIcon className="studio-delivery-truck h-auto w-9 text-studio-ink" />
            </div>
            <h1
              id="delivery-heading"
              ref={confirmationHeading}
              tabIndex={-1}
              className="font-display text-3xl font-medium tracking-tight"
            >
              Your delivery is on the way
            </h1>
            <p className="mt-2 mb-6 text-sm text-studio-soft">
              Your {rentalPeriods[confirmedPeriod].label.toLowerCase()} workspace rental is
              confirmed.
            </p>
            <Link href="/studio" className={primaryAction}>
              Design new workspace
            </Link>
          </section>
        ) : (
          <CartContents
            items={items}
            hydrated={hydrated}
            onRemove={removeItem}
            onConfirm={confirmRental}
          />
        )}
      </main>
    </div>
  );
}
