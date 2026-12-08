import type { RefObject } from 'react';
import { MoonIcon, SunIcon } from '@/components/icons';
import type { Theme } from '@/config/studio/studio-images';

export function StudioControls({
  controlsRef,
  theme,
  onThemeChange,
}: {
  controlsRef: RefObject<HTMLDivElement | null>;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
}) {
  return (
    <div
      ref={controlsRef}
      className="pointer-events-none absolute top-4 right-4 left-4 z-20 flex flex-wrap items-center justify-between gap-2 lg:static lg:col-start-1 lg:flex lg:flex-col lg:items-start lg:justify-start lg:gap-2.5 lg:self-start [&>*]:pointer-events-auto"
    >
      <div className="flex h-[30px] items-center gap-[7px] rounded-full bg-studio-surface px-[11px] ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset">
        <span className="text-[11px] leading-[14px] font-medium whitespace-nowrap text-studio-ink">
          West Studio
        </span>
        <span className="h-2.5 w-px bg-studio-ink/20" />
        <span className="text-[11px] leading-[14px] whitespace-nowrap text-studio-muted">
          21 m²
        </span>
      </div>

      <div
        role="group"
        aria-label="Lighting"
        className="flex w-full max-w-[184px] gap-1.5 rounded-[18px] bg-studio-surface p-1 ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset"
      >
        <button
          type="button"
          onClick={() => onThemeChange('day')}
          aria-pressed={theme === 'day'}
          className={`flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-2xl text-[13px] transition-colors ${
            theme === 'day'
              ? 'bg-studio-accent font-semibold text-studio-accent-ink'
              : 'text-studio-muted hover:bg-studio-ink/5'
          }`}
        >
          <SunIcon className="size-[17px]" />
          Day
        </button>
        <button
          type="button"
          onClick={() => onThemeChange('night')}
          aria-pressed={theme === 'night'}
          className={`flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[14px] text-[13px] transition-colors ${
            theme === 'night'
              ? 'bg-studio-accent font-semibold text-studio-accent-ink'
              : 'text-studio-muted hover:bg-studio-ink/5'
          }`}
        >
          <MoonIcon className="size-[17px]" />
          Night
        </button>
      </div>
    </div>
  );
}
