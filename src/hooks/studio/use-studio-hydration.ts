import { useEffect } from 'react';
import { useSetAtom } from 'jotai';
import { hydratedAtom, studioSetupAtom } from '@/state/studio/atoms';
import { readStoredSetup } from '@/state/studio/setup-storage';

export function useStudioHydration() {
  const setSetup = useSetAtom(studioSetupAtom);
  const setHydrated = useSetAtom(hydratedAtom);

  useEffect(() => {
    setSetup(readStoredSetup());
    setHydrated(true);
  }, [setSetup, setHydrated]);
}
