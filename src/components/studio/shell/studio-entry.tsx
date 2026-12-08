'use client';

import { StudioImagesContext } from '@/state/studio/studio-images-context';
import { useStudioEntry } from '@/hooks/studio/use-studio-entry';
import StudioConfigurator from '../configurator/studio-configurator';
import { StudioLoading } from './studio-loading';

export function StudioEntry() {
  const { hydrated, theme, workspaceKey, progress, retry } = useStudioEntry();

  if (!hydrated || progress?.status !== 'ready') {
    return <StudioLoading theme={theme} progress={progress} onRetry={retry} />;
  }
  return (
    <StudioImagesContext.Provider value={progress.images}>
      <StudioConfigurator key={workspaceKey} />
    </StudioImagesContext.Provider>
  );
}
