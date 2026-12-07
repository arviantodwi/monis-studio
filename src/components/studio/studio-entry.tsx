'use client';

import { useLayoutEffect, useState } from 'react';
import { StudioImagesContext } from './prepared-studio-image';
import StudioConfigurator from './studio-configurator';
import { StudioLoading } from './studio-loading';
import { watchStudioImages, type StudioProgress } from './studio-preload';
import { useStudioSetup } from './studio-setup-provider';

export function StudioEntry() {
  const { hydrated, theme, workspaceKey } = useStudioSetup();
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState<StudioProgress>();

  useLayoutEffect(() => {
    if (!hydrated) return;
    return watchStudioImages(setProgress);
  }, [attempt, hydrated]);

  if (!hydrated || progress?.status !== 'ready') {
    return (
      <StudioLoading
        theme={theme}
        progress={progress}
        onRetry={() => {
          if (progress?.reloadOnRetry) window.location.reload();
          else setAttempt((current) => current + 1);
        }}
      />
    );
  }
  return (
    <StudioImagesContext.Provider value={progress.images}>
      <StudioConfigurator key={workspaceKey} />
    </StudioImagesContext.Provider>
  );
}
