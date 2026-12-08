import { createContext } from 'react';
import type { PreparedStudioImages } from '@/lib/studio/preload';

export const StudioImagesContext = createContext<PreparedStudioImages | null>(null);
