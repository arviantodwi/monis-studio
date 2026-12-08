import { useMemo } from 'react';
import { buildStudioScene, type StudioSceneInput } from '@/lib/studio/scene';

export function useStudioScene(input: StudioSceneInput) {
  const { room, stage, wide, view, setup, drag, roomPreview, scalePhase } = input;
  return useMemo(
    () => buildStudioScene({ room, stage, wide, view, setup, drag, roomPreview, scalePhase }),
    [room, stage, wide, view, setup, drag, roomPreview, scalePhase],
  );
}
