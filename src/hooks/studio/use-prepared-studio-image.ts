import { useContext } from 'react';
import { studioImageKey, type StudioImage } from '@/config/studio/studio-images';
import { StudioImagesContext } from '@/state/studio/studio-images-context';

export function usePreparedStudioImage({ src, sizes }: StudioImage) {
  const images = useContext(StudioImagesContext);
  const key = studioImageKey({ src, sizes });
  const decoded = images?.get(key) ?? null;
  // The loader pinned src to the exact optimized URL the browser decoded.
  const source = decoded ? { src: decoded.src, unoptimized: true } : { src, sizes };
  return { key, decoded, source };
}
