'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';
import type { Theme } from './desk-placement';
import { emptySetup, restoreSetup, serializeSetup, type StudioSetup } from './studio-setup';

type StudioView = 'room' | 'desk';
type StudioState = {
  setup: StudioSetup;
  setSetup: Dispatch<SetStateAction<StudioSetup>>;
  hydrated: boolean;
  theme: Theme;
  setTheme: Dispatch<SetStateAction<Theme>>;
  view: StudioView;
  setView: Dispatch<SetStateAction<StudioView>>;
};

const SetupContext = createContext<StudioState | null>(null);
const STORAGE_KEY = 'monis-studio-placed-desk';

export function StudioSetupProvider({ children }: { children: ReactNode }) {
  const [setup, setSetup] = useState(emptySetup);
  const [hydrated, setHydrated] = useState(false);
  const [theme, setTheme] = useState<Theme>('day');
  const [view, setView] = useState<StudioView>('room');

  useEffect(() => {
    try {
      setSetup(restoreSetup(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      // The setup still works in memory when storage is unavailable.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const saved = serializeSetup(setup);
      if (saved === null) window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, saved);
    } catch {
      // The studio layout retains the setup while navigating within it.
    }
  }, [hydrated, setup]);

  return (
    <SetupContext.Provider value={{ setup, setSetup, hydrated, theme, setTheme, view, setView }}>
      {children}
    </SetupContext.Provider>
  );
}

export function useStudioSetup() {
  const context = useContext(SetupContext);
  if (!context) throw new Error('useStudioSetup needs a StudioSetupProvider');
  return context;
}
