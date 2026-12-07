'use client';

import { useLayoutEffect, useState } from 'react';
import StudioConfigurator from './studio-configurator';
import { StudioLoading } from './studio-loading';
import { prepareStudio, type StudioProgress } from './studio-preload';
import { useStudioSetup } from './studio-setup-provider';

export function StudioEntry() {
  const { hydrated, theme } = useStudioSetup();
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState<StudioProgress>();

  useLayoutEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    void prepareStudio(controller.signal, setProgress);
    return () => controller.abort();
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
  return <StudioConfigurator />;
}
