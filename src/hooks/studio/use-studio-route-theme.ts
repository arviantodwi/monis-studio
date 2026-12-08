import { useLayoutEffect, useRef } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import { usePathname } from 'next/navigation';
import { themeAtom, workspaceKeyAtom } from '@/state/studio/atoms';

export function useStudioRouteTheme() {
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
}
