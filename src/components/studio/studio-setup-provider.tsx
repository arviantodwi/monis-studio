'use client';

import { Provider, useAtom, useAtomValue, useSetAtom, type Store } from 'jotai';
import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import {
  hydratedAtom,
  startNewWorkspaceAtom,
  studioSetupAtom,
  themeAtom,
  viewAtom,
  workspaceKeyAtom,
} from './studio-atoms';
import { readStoredSetup } from './studio-setup-storage';

function StudioHydration() {
  const setSetup = useSetAtom(studioSetupAtom);
  const setHydrated = useSetAtom(hydratedAtom);

  useEffect(() => {
    setSetup(readStoredSetup());
    setHydrated(true);
  }, [setSetup, setHydrated]);

  return null;
}

function StudioRouteTheme() {
  const pathname = usePathname();
  const workspaceKey = useAtomValue(workspaceKeyAtom);
  const setTheme = useSetAtom(themeAtom);
  const openedWorkspaceKey = useRef(workspaceKey);

  useLayoutEffect(() => {
    if (pathname !== '/studio' || openedWorkspaceKey.current === workspaceKey) return;
    // Leave the delivery page in its original theme until the new workspace opens.
    openedWorkspaceKey.current = workspaceKey;
    setTheme('day');
  }, [pathname, workspaceKey, setTheme]);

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

/**
 * Temporary adapter while the studio consumers move from context to atoms.
 */
export function useStudioSetup() {
  const [setup, setSetup] = useAtom(studioSetupAtom);
  const hydrated = useAtomValue(hydratedAtom);
  const [theme, setTheme] = useAtom(themeAtom);
  const [view, setView] = useAtom(viewAtom);
  const workspaceKey = useAtomValue(workspaceKeyAtom);
  const resetAfterCheckout = useSetAtom(startNewWorkspaceAtom);
  return {
    setup,
    setSetup,
    hydrated,
    theme,
    setTheme,
    view,
    setView,
    workspaceKey,
    resetAfterCheckout,
  };
}
