import { useLayoutEffect, useRef, useState } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import type { CartCategory } from '@/config/studio/cart';
import { rentalPeriods, type RentalPeriod } from '@/config/studio/rental';
import { removeSetupItem, weeklyTotal, type CartItem } from '@/lib/studio/setup';
import {
  cartItemsAtom,
  hydratedAtom,
  startNewWorkspaceAtom,
  studioSetupAtom,
  themeAtom,
  weeklyTotalAtom,
} from '@/state/studio/atoms';

export function useStudioCart() {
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

  function removeItem(category: CartCategory) {
    setSetup((current) => removeSetupItem(current, category));
  }

  return {
    items,
    hydrated,
    theme,
    confirmedPeriod,
    confirmationHeading,
    confirmRental,
    removeItem,
  };
}

export function useStudioCartPreview() {
  const items = useAtomValue(cartItemsAtom);
  const total = useAtomValue(weeklyTotalAtom);
  const hydrated = useAtomValue(hydratedAtom);
  return { items, total, hydrated };
}

export function useCartContents({
  items,
  onRemove,
}: {
  items: CartItem[];
  onRemove: (category: CartCategory) => void;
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

  function requestRemove(item: CartItem) {
    if (item.category === 'desk' && dependents.length) {
      setConfirmDeskRemoval((open) => !open);
    } else {
      remove(item);
    }
  }

  function cancelDeskRemoval() {
    setConfirmDeskRemoval(false);
    deskRemoveButton.current?.focus();
  }

  return {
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
  };
}
