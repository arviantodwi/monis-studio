'use client';

import Image, { type ImageProps } from 'next/image';
import { createContext, useContext } from 'react';
import { studioImageKey, type StudioImage } from '@/config/studio/studio-images';
import type { PreparedStudioImages } from '@/lib/studio/preload';
import { StudioCutoutShade, type Cutout } from './studio-cutout-shade';

export const StudioImagesContext = createContext<PreparedStudioImages | null>(null);

export function PreparedStudioImage({
  src,
  sizes,
  cutout,
  ...props
}: StudioImage & Omit<ImageProps, 'src' | 'sizes'> & { cutout?: Cutout }) {
  const images = useContext(StudioImagesContext);
  const key = studioImageKey({ src, sizes });
  const decoded = images?.get(key);
  // The loader pinned src to the exact optimized URL the browser decoded.
  // A new artwork gets a new img; resolution upgrades keep the same artwork in place.
  const image = (
    <Image
      key={key}
      {...props}
      {...(decoded ? { src: decoded.src, unoptimized: true } : { src, sizes })}
      decoding="sync"
    />
  );
  if (!cutout) return image;
  const shadow =
    cutout.category === 'desk'
      ? 'drop-shadow-[0_2px_3px_rgba(45,28,12,0.20)]'
      : 'drop-shadow-[0_2px_2px_rgba(45,28,12,0.18)] group-focus-within:drop-shadow-[0_0_2px_var(--studio-accent)]';
  return (
    <span
      data-studio-cutout=""
      className={`pointer-events-none absolute inset-0 isolate ${shadow}`}
    >
      {image}
      <StudioCutoutShade cutout={cutout} decoded={decoded} src={src} />
    </span>
  );
}
