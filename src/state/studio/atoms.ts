import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import type { Theme } from '@/config/studio/studio-images';
import type { StudioView } from '@/config/studio/viewport';
import { cartItems, emptySetup, weeklyTotal } from '@/lib/studio/setup';
import { STUDIO_STORAGE_KEY, studioSetupStorage } from './setup-storage';

export const studioSetupAtom = atomWithStorage(STUDIO_STORAGE_KEY, emptySetup, studioSetupStorage);

export const hydratedAtom = atom(false);
export const themeAtom = atom<Theme>('day');
export const viewAtom = atom<StudioView>('room');
export const workspaceKeyAtom = atom(0);

export const cartItemsAtom = atom((get) => cartItems(get(studioSetupAtom)));
export const weeklyTotalAtom = atom((get) => weeklyTotal(get(cartItemsAtom)));

export const resetStudioAtom = atom(null, (_get, set) => {
  set(studioSetupAtom, emptySetup);
  set(viewAtom, 'room');
  set(themeAtom, 'day');
});

export const startNewWorkspaceAtom = atom(null, (_get, set) => {
  set(studioSetupAtom, emptySetup);
  set(viewAtom, 'room');
  set(workspaceKeyAtom, (key) => key + 1);
});
