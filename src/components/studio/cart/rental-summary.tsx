import { rentalPeriods, type RentalPeriod } from '@/config/studio/rental';
import { formatRent } from '@/lib/studio/setup';

const primaryAction =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-studio-primary px-4 text-sm font-semibold text-studio-primary-ink hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-studio-ink';

export function RentalSummary({
  itemCount,
  total,
  period,
  suffix,
  onPeriodChange,
  onConfirm,
}: {
  itemCount: string;
  total: number;
  period: RentalPeriod;
  suffix: string;
  onPeriodChange: (period: RentalPeriod) => void;
  onConfirm: () => void;
}) {
  return (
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
                onChange={() => onPeriodChange(option)}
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
      <button type="button" onClick={onConfirm} className={`${primaryAction} mt-6 w-full`}>
        Confirm and pay
      </button>
    </aside>
  );
}
