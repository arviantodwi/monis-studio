'use client';

import Image, { type ImageProps } from 'next/image';
import type { StudioImage } from '@/config/studio/studio-images';
import type { Cutout } from '@/lib/studio/cutout-shade';
import { usePreparedStudioImage } from '@/hooks/studio/use-prepared-studio-image';
import { StudioCutoutShade } from './studio-cutout-shade';

export function PreparedStudioImage({
  src,
  sizes,
  cutout,
  ...props
}: StudioImage & Omit<ImageProps, 'src' | 'sizes'> & { cutout?: Cutout }) {
  const { key, decoded, source } = usePreparedStudioImage({ src, sizes });
  // A new artwork gets a new img; resolution upgrades keep the same artwork in place.
  const image = <Image key={key} {...props} {...source} decoding="sync" />;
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
