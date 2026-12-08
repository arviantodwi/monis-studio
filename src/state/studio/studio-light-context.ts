import { createContext } from 'react';

export type StudioLight = { windowX: number; amberX: number };

export const StudioLightContext = createContext<StudioLight | null>(null);
