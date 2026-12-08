export function StudioToast({ message }: { message: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="studio-toast-in fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-studio-border bg-studio-bar px-4 py-2 text-xs font-medium whitespace-nowrap text-studio-ink shadow-lg"
    >
      {message}
    </div>
  );
}
