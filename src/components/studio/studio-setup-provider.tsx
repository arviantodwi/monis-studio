'use client';

import { Provider, type Store } from 'jotai';
import type { ReactNode } from 'react';
import { useStudioHydration } from '@/hooks/studio/use-studio-hydration';
import { useStudioRouteTheme } from '@/hooks/studio/use-studio-route-theme';

function StudioHydration() {
  useStudioHydration();
  return null;
}

function StudioRouteTheme() {
  useStudioRouteTheme();
  return null;
}

export function StudioSetupProvider({ children, store }: { children: ReactNode; store?: Store }) {
  return (
    <Provider store={store}>
      <StudioHydration />
      <StudioRouteTheme />
      {children}
    </Provider>
  );
}
