import Link from 'next/link';
import type { StudioProgress } from '@/lib/studio/preload';
import { AsteriskIcon } from '@/components/icons';
import type { Theme } from '@/config/studio/studio-images';

export function StudioLoading({
  progress,
  theme = 'day',
  onRetry,
}: {
  progress?: StudioProgress;
  theme?: Theme;
  onRetry?: () => void;
}) {
  const failed = progress?.status === 'error';
  return (
    <main
      data-theme={theme}
      className="studio-theme grid min-h-svh place-items-center bg-studio-page text-studio-ink"
    >
      <div className="flex w-64 flex-col items-center text-center">
        <AsteriskIcon
          className={`mb-6 size-9 text-studio-accent-text ${failed ? '' : 'motion-safe:animate-spin motion-safe:[animation-duration:3s]'}`}
        />
        <h1 aria-live="polite" className="text-xl font-semibold tracking-tight">
          {failed ? 'Studio couldn’t finish loading' : 'Preparing your studio'}
        </h1>
        {progress && (
          <>
            <progress
              aria-label="Studio assets ready"
              value={progress.ready}
              max={progress.total}
              className="studio-load-progress mt-5 h-1 w-full overflow-hidden rounded-full"
            />
            <p className="mt-2 text-xs text-studio-soft tabular-nums">
              {progress.ready} of {progress.total} ready
            </p>
          </>
        )}
        {failed && (
          <div className="mt-5 flex items-center gap-4 text-sm">
            <button
              type="button"
              onClick={onRetry}
              className="rounded-full bg-studio-primary px-4 py-2 font-semibold text-studio-primary-ink"
            >
              Retry
            </button>
            <Link href="/" className="text-studio-soft underline">
              Back to home
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
