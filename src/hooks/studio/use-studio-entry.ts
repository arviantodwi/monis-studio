import { useLayoutEffect, useState } from 'react';
import { useAtomValue } from 'jotai';
import { watchStudioImages, type StudioProgress } from '@/lib/studio/preload';
import { hydratedAtom, themeAtom, workspaceKeyAtom } from '@/state/studio/atoms';

export function useStudioEntry() {
  const hydrated = useAtomValue(hydratedAtom);
  const theme = useAtomValue(themeAtom);
  const workspaceKey = useAtomValue(workspaceKeyAtom);
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState<StudioProgress>();

  useLayoutEffect(() => {
    if (!hydrated) return;
    return watchStudioImages(setProgress);
  }, [attempt, hydrated]);

  function retry() {
    if (progress?.reloadOnRetry) window.location.reload();
    else setAttempt((current) => current + 1);
  }

  return { hydrated, theme, workspaceKey, progress, retry };
}
