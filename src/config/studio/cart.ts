import type { FurnitureCategory } from './furniture';

export type CartCategory = 'desk' | FurnitureCategory;

export const cartCategoryLabels: Record<CartCategory, string> = {
  desk: 'Desk',
  chair: 'Chair',
  monitor: 'Monitor',
  lamp: 'Lighting',
};
