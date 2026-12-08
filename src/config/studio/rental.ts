export const rentalPeriods = {
  week: { label: 'Weekly', suffix: '/wk', weeks: 1 },
  month: { label: 'Monthly', suffix: '/mo', weeks: 4 },
} as const;

export type RentalPeriod = keyof typeof rentalPeriods;
