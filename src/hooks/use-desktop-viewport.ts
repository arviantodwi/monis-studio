import { useSyncExternalStore } from 'react';
import { desktopQuery } from '@/config/viewport';

function subscribe(onChange: () => void) {
  const viewport = window.matchMedia(desktopQuery);
  viewport.addEventListener('change', onChange);
  return () => viewport.removeEventListener('change', onChange);
}

function isDesktop() {
  return window.matchMedia(desktopQuery).matches;
}

export function useDesktopViewport() {
  // CSS hides the wrapper on small screens before React knows the viewport.
  return useSyncExternalStore(subscribe, isDesktop, () => true);
}
