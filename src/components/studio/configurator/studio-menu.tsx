import { MoreVerticalIcon } from '@/components/icons';

export function StudioMenu({
  open,
  onToggle,
  onClose,
  onReset,
}: {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onReset: () => void;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls="studio-options"
        aria-label="More options"
        className="flex h-[38px] w-10 items-center justify-center rounded-2xl bg-studio-control text-studio-control-ink transition-colors hover:bg-studio-ink/10 focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <MoreVerticalIcon className="size-5" />
      </button>

      {open ? (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close options"
            className="fixed inset-0 z-40 cursor-default"
            onClick={onClose}
          />
          <div
            id="studio-options"
            className="absolute top-[calc(100%+8px)] right-0 z-50 w-52 rounded-2xl border border-studio-border bg-studio-bar p-1.5 shadow-xl"
          >
            <button
              type="button"
              onClick={onReset}
              className="w-full rounded-xl px-3 py-2 text-left text-sm text-studio-ink transition-colors hover:bg-studio-ink/5"
            >
              Reset setup
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
