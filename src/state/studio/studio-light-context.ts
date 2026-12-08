import { createContext } from 'react';
import type { StudioLight } from '@/lib/studio/scene';

export type { StudioLight };

export const StudioLightContext = createContext<StudioLight | null>(null);
