import { availableDesk, type AvailableDesk } from './desk-catalog';
import { clamp, legacyWallPosition, type Point } from './desk-placement';
import {
  furnitureCatalog,
  furnitureImage,
  restoreFurniture,
  type FurnitureCategory,
  type FurnitureSelection,
} from './furniture-placement';

export type StudioSetup = {
  desk: { id: AvailableDesk['id']; t: number } | null;
  furniture: FurnitureSelection;
};

export const emptySetup: StudioSetup = { desk: null, furniture: {} };

export function restoreSetup(raw: string | null): StudioSetup {
  if (!raw) return emptySetup;
  try {
    const saved = JSON.parse(raw) as {
      id?: unknown;
      t?: unknown;
      x?: unknown;
      furniture?: unknown;
    };
    if (!saved || typeof saved !== 'object') return emptySetup;
    const desk = availableDesk(saved.id);
    const t =
      typeof saved.t === 'number' && Number.isFinite(saved.t)
        ? saved.t
        : typeof saved.x === 'number' && Number.isFinite(saved.x)
          ? legacyWallPosition(saved.x)
          : null;
    const placed = desk && t !== null ? { id: desk.id, t: clamp(t, 0, 1) } : null;
    return { desk: placed, furniture: restoreFurniture(saved.furniture, placed !== null) };
  } catch {
    return emptySetup;
  }
}

export function serializeSetup({ desk, furniture }: StudioSetup): string | null {
  if (Object.keys(furniture).length) return JSON.stringify({ ...desk, furniture });
  return desk ? JSON.stringify(desk) : null;
}

export type CartCategory = 'desk' | FurnitureCategory;

export function removeSetupItem(
  setup: StudioSetup,
  category: CartCategory,
  chairPosition?: Point,
): StudioSetup {
  if (category === 'desk') {
    const { chair } = setup.furniture;
    return { desk: null, furniture: chair ? { chair: { ...chair, ...chairPosition } } : {} };
  }
  const furniture = { ...setup.furniture };
  delete furniture[category];
  return { ...setup, furniture };
}

export type CartItem = {
  id: string;
  category: CartCategory;
  name: string;
  image: string;
  weeklyCents: number;
};

export function cartItems({ desk, furniture }: StudioSetup): CartItem[] {
  const selectedDesk = availableDesk(desk?.id);
  const items: CartItem[] = selectedDesk ? [{ ...selectedDesk, category: 'desk' }] : [];
  for (const item of furnitureCatalog) {
    if (furniture[item.category]?.id === item.id && (selectedDesk || item.category === 'chair')) {
      items.push({ ...item, image: furnitureImage(item) });
    }
  }
  return items;
}

export function weeklyTotal(items: readonly CartItem[]) {
  return items.reduce((total, item) => total + item.weeklyCents, 0);
}

export const rentalPeriods = {
  week: { label: 'Weekly', suffix: '/wk', weeks: 1 },
  month: { label: 'Monthly', suffix: '/mo', weeks: 4 },
} as const;
export type RentalPeriod = keyof typeof rentalPeriods;

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatRent(weeklyCents: number, period: RentalPeriod = 'week') {
  return dollars.format((weeklyCents * rentalPeriods[period].weeks) / 100);
}
