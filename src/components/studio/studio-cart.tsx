'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useAtomValue, useSetAtom } from 'jotai';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRightIcon, ShoppingBagIcon, TruckIcon } from '@/components/icons';
import type { CartCategory } from '@/config/studio/cart';
import { rentalPeriods, type RentalPeriod } from '@/config/studio/rental';
import { formatRent, removeSetupItem, weeklyTotal, type CartItem } from '@/lib/studio/setup';
import {
  cartItemsAtom,
  hydratedAtom,
  startNewWorkspaceAtom,
  studioSetupAtom,
  themeAtom,
} from '@/state/studio/atoms';
import { StudioTopbar } from './studio-topbar';

const categories: Record<CartCategory, string> = {
  desk: 'Desk',
  chair: 'Chair',
  monitor: 'Monitor',
  lamp: 'Lighting',
};

const primaryAction =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-studio-primary px-4 text-sm font-semibold text-studio-primary-ink hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-studio-ink';

const messagePanel =
  'flex flex-col items-center justify-center rounded-[24px] border border-studio-width-border bg-studio-bar px-8 py-14 text-center';

export function StudioCart() {
  const items = useAtomValue(cartItemsAtom);
  const hydrated = useAtomValue(hydratedAtom);
  const theme = useAtomValue(themeAtom);
  const setSetup = useSetAtom(studioSetupAtom);
  const startNewWorkspace = useSetAtom(startNewWorkspaceAtom);
  const [confirmedPeriod, setConfirmedPeriod] = useState<RentalPeriod | null>(null);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    if (!confirmedPeriod) return;
    confirmationHeading.current?.focus();
    // The router can hide this page without unmounting it. Reopen it as a cart.
    return () => setConfirmedPeriod(null);
  }, [confirmedPeriod]);

  function confirmRental(period: RentalPeriod) {
    setConfirmedPeriod(period);
    startNewWorkspace();
  }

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
            onRemove={(category) => setSetup((current) => removeSetupItem(current, category))}
            onConfirm={confirmRental}
          />
        )}
      </main>
    </div>
  );
}

function CartContents({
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
  const [period, setPeriod] = useState<RentalPeriod>('week');
  const [confirmDeskRemoval, setConfirmDeskRemoval] = useState(false);
  const [update, setUpdate] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const deskRemoveButton = useRef<HTMLButtonElement>(null);
  const total = weeklyTotal(items);
  const { suffix } = rentalPeriods[period];
  const dependents = items.filter(({ category }) => category === 'monitor' || category === 'lamp');
  const itemCount = `${items.length} ${items.length === 1 ? 'item' : 'items'}`;

  function remove(item: CartItem) {
    onRemove(item.category);
    setConfirmDeskRemoval(false);
    setUpdate(
      item.category === 'desk' && dependents.length
        ? `Removed ${item.name}, along with ${dependents.map((entry) => entry.name).join(' and ')}.`
        : `Removed ${item.name}.`,
    );
    heading.current?.focus();
  }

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
                  <li key={item.id} className="py-4">
                    <div className="flex items-center gap-4">
                      <div className="relative size-[68px] shrink-0 rounded-xl bg-white">
                        <Image
                          src={item.image}
                          alt=""
                          fill
                          sizes="68px"
                          className="object-contain p-2"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="mb-0.5 text-xs text-studio-soft">
                          {categories[item.category]}
                        </p>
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
                          ref={needsConfirmation ? deskRemoveButton : undefined}
                          aria-label={`Remove ${item.name}`}
                          aria-expanded={needsConfirmation ? confirmDeskRemoval : undefined}
                          onClick={() =>
                            needsConfirmation
                              ? setConfirmDeskRemoval((open) => !open)
                              : remove(item)
                          }
                          className="mt-1 rounded-sm text-xs text-studio-soft underline underline-offset-4 hover:text-studio-ink focus-visible:outline-2"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    {needsConfirmation && confirmDeskRemoval && (
                      <div className="mt-3 rounded-xl border border-studio-width-border bg-studio-page px-4 py-3">
                        <p className="text-sm">
                          Removing {item.name} also removes{' '}
                          {dependents.map((entry) => entry.name).join(' and ')} from your setup.
                        </p>
                        <div className="mt-2 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeskRemoval(false);
                              deskRemoveButton.current?.focus();
                            }}
                            className="rounded-sm px-1 py-1 text-xs font-semibold focus-visible:outline-2"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => remove(item)}
                            className="rounded-lg bg-studio-primary px-3 py-1.5 text-xs font-semibold text-studio-primary-ink focus-visible:outline-2 focus-visible:outline-offset-2"
                          >
                            Remove these items
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <aside
            aria-labelledby="rental-summary-heading"
            className="rounded-[24px] border border-studio-width-border bg-studio-bar p-6"
          >
            <h2 id="rental-summary-heading" className="font-display text-xl font-medium">
              Rental summary
            </h2>
            <fieldset className="mt-4">
              <legend className="mb-2 text-xs font-semibold text-studio-soft">Rental period</legend>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-studio-seg p-1">
                {(['week', 'month'] as const).map((option) => (
                  <label key={option} className="cursor-pointer">
                    <input
                      type="radio"
                      name="rental-period"
                      value={option}
                      checked={period === option}
                      onChange={() => setPeriod(option)}
                      className="peer sr-only"
                    />
                    <span className="block rounded-lg px-2 py-2 text-center text-sm text-studio-soft peer-checked:bg-studio-seg-active peer-checked:font-semibold peer-checked:text-studio-seg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-studio-ink">
                      {rentalPeriods[option].label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div
              aria-live="polite"
              className="mt-5 flex items-end justify-between gap-2 border-t border-studio-width-border pt-4"
            >
              <div>
                <p className="text-sm font-semibold">Rent total</p>
                <p className="mt-0.5 text-xs text-studio-soft">{itemCount} · USD incl. VAT</p>
              </div>
              <p className="text-2xl leading-none font-bold tabular-nums">
                {formatRent(total, period)}
                <span className="text-xs font-semibold text-studio-soft">{suffix}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onConfirm(period)}
              className={`${primaryAction} mt-6 w-full`}
            >
              Confirm and pay
            </button>
          </aside>
        </div>
      )}
    </>
  );
}
