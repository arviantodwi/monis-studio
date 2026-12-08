import { emptySetup, restoreSetup, serializeSetup, type StudioSetup } from '@/lib/studio/setup';

export const STUDIO_STORAGE_KEY = 'monis-studio-placed-desk';

/**
 * The subset of the SyncStorage shape used by `atomWithStorage`. Jotai does not
 * export the type from its public entry points.
 */
export type StudioSetupStorage = {
  getItem: (key: string, initialValue: StudioSetup) => StudioSetup;
  setItem: (key: string, newValue: StudioSetup) => void;
  removeItem: (key: string) => void;
  subscribe: (
    key: string,
    callback: (value: StudioSetup) => void,
    initialValue: StudioSetup,
  ) => () => void;
};

function studioLocalStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readStoredSetup(): StudioSetup {
  return studioSetupStorage.getItem(STUDIO_STORAGE_KEY, emptySetup);
}

export const studioSetupStorage: StudioSetupStorage = {
  getItem(key, initialValue) {
    try {
      const storage = studioLocalStorage();
      if (!storage) return initialValue;
      return restoreSetup(storage.getItem(key));
    } catch {
      return initialValue;
    }
  },
  setItem(key, value) {
    try {
      const storage = studioLocalStorage();
      if (!storage) return;
      const serialized = serializeSetup(value);
      if (serialized === null) storage.removeItem(key);
      else storage.setItem(key, serialized);
    } catch {
      // Keep the setup in memory when the browser blocks storage.
    }
  },
  removeItem(key) {
    try {
      studioLocalStorage()?.removeItem(key);
    } catch {
      // Keep the setup in memory when the browser blocks storage.
    }
  },
  subscribe(key, callback, initialValue) {
    try {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
        return () => {};
      }
      const handleStorage = (event: StorageEvent) => {
        if (event.key !== key) return;
        try {
          callback(restoreSetup(event.newValue));
        } catch {
          callback(initialValue);
        }
      };
      window.addEventListener('storage', handleStorage);
      return () => window.removeEventListener('storage', handleStorage);
    } catch {
      return () => {};
    }
  },
};
