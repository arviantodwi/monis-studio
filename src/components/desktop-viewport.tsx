'use client';

import { useSyncExternalStore, type ReactNode } from 'react';

export const desktopQuery = '(min-width: 1024px)';

function subscribe(onChange: () => void) {
  const viewport = window.matchMedia(desktopQuery);
  viewport.addEventListener('change', onChange);
  return () => viewport.removeEventListener('change', onChange);
}

function isDesktop() {
  return window.matchMedia(desktopQuery).matches;
}

export function DesktopViewport({ children }: { children: ReactNode }) {
  // CSS hides this wrapper on small screens before React knows the viewport.
  const supported = useSyncExternalStore(subscribe, isDesktop, () => true);
  return <div className="desktop-viewport">{supported ? children : null}</div>;
}
