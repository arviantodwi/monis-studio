import { atom } from 'jotai';
import { atomWithStorage } from 'jotai/utils';
import type { Theme } from './desk-placement';
import { cartItems, emptySetup, weeklyTotal } from './studio-setup';
import { STUDIO_STORAGE_KEY, studioSetupStorage } from './studio-setup-storage';

export type StudioView = 'room' | 'desk';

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
