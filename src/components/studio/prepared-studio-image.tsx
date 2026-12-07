'use client';

import Image, { type ImageProps } from 'next/image';
import { createContext, useContext } from 'react';
import { studioImageKey, type StudioImage } from './studio-images';
import type { PreparedStudioImages } from './studio-preload';

export const StudioImagesContext = createContext<PreparedStudioImages | null>(null);

export function PreparedStudioImage({
  src,
  sizes,
  ...props
}: StudioImage & Omit<ImageProps, 'src' | 'sizes'>) {
  const images = useContext(StudioImagesContext);
  const key = studioImageKey({ src, sizes });
  const decoded = images?.get(key);
  // The loader pinned src to the exact optimized URL the browser decoded.
  // A new artwork gets a new img; resolution upgrades keep the same artwork in place.
  return (
    <Image
      key={key}
      {...props}
      {...(decoded ? { src: decoded.src, unoptimized: true } : { src, sizes })}
      decoding="sync"
    />
  );
}
