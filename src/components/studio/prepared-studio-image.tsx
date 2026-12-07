'use client';

import Image, { type ImageProps } from 'next/image';
import { createContext, useContext, type CSSProperties } from 'react';
import type { CartCategory } from './studio-setup';
import { studioImageKey, type StudioImage } from './studio-images';
import type { PreparedStudioImages } from './studio-preload';

export const StudioImagesContext = createContext<PreparedStudioImages | null>(null);

type Cutout = { category: CartCategory; left: number; flipped?: boolean };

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
  return (
    <>
      {image}
      <span
        aria-hidden="true"
        data-cutout-shade={cutout.category}
        className="pointer-events-none absolute inset-0"
        style={
          {
            maskImage: `url("${decoded?.src ?? src}")`,
            '--studio-cutout-left': `${cutout.left}px`,
            '--studio-light-direction': cutout.flipped ? 'to left' : 'to right',
          } as CSSProperties
        }
      />
    </>
  );
}
