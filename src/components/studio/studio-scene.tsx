import type { CSSProperties } from 'react';
import { CloseIcon } from '../icons';
import {
  backdropPosition,
  fitStudioPhoto,
  type DeskGeometry,
  type RoomSize,
  type Theme,
} from './desk-placement';
import { PreparedStudioImage } from './prepared-studio-image';
import { backdropImage, type StudioImage } from './studio-images';

export function studioLightStyle(room: RoomSize, deskView: boolean, wide: boolean): CSSProperties {
  const photo = fitStudioPhoto(room, deskView, wide);
  // The blue window reflection and amber pool occupy different parts of each photo.
  const windowX = deskView ? 0.08 : 0.36;
  const amberX = deskView ? 0.98 : 0.8;
  return {
    '--studio-window-x': `${photo.left + photo.width * windowX}px`,
    '--studio-amber-x': `${photo.left + photo.width * amberX}px`,
  } as CSSProperties;
}

export function StudioBackdrop({
  deskView,
  theme,
  wide,
}: {
  deskView: boolean;
  theme: Theme;
  wide: boolean;
}) {
  // Keep the amber reflection at the right end of the wall in a portrait crop.
  const { x, y } = backdropPosition(deskView, wide);
  return (
    <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
      {(['day', 'night'] as const).map((lighting) => (
        <PreparedStudioImage
          key={lighting}
          {...backdropImage(lighting, deskView)}
          alt=""
          draggable={false}
          fill
          loading="eager"
          className={`object-cover transition-opacity duration-700 ${theme === lighting ? 'opacity-100' : 'opacity-0'}`}
          style={{ objectPosition: `${x}% ${y}%` }}
        />
      ))}
      <div hidden className="studio-shade absolute inset-x-0 bottom-0" />
    </div>
  );
}

type DeskProps = {
  name: string;
  image: StudioImage;
  geometry: DeskGeometry;
  hidden?: boolean;
  preview?: 'valid' | 'invalid';
  scalePhase?: 'in' | 'out';
  onGrab?: (event: React.PointerEvent<HTMLElement>) => void;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  onRemove?: () => void;
};

export function PlacedDeskPiece({
  name,
  image,
  geometry,
  hidden,
  preview,
  scalePhase,
  onGrab,
  onKeyDown,
  onRemove,
}: DeskProps) {
  return (
    <div
      aria-hidden={preview ? true : undefined}
      data-preview-scale={preview ? (scalePhase ?? 'steady') : undefined}
      className={`group absolute z-10 ${hidden || preview ? 'pointer-events-none' : ''}`}
      style={{
        left: geometry.left,
        top: geometry.top,
        width: geometry.width,
        height: geometry.height,
        opacity: hidden ? 0 : preview === 'invalid' ? 0.4 : preview ? 0.92 : 1,
      }}
    >
      <div
        role={preview ? undefined : 'group'}
        tabIndex={preview ? undefined : 0}
        aria-label={preview ? undefined : onGrab ? `Move ${name}` : name}
        aria-describedby={preview ? undefined : 'studio-desk-keys'}
        className={`absolute inset-0 origin-top-left select-none focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:outline-none ${onGrab ? 'cursor-grab touch-none active:cursor-grabbing' : ''}`}
        style={{ transform: `matrix(1, ${geometry.shear}, 0, 1, 0, 0)` }}
        onPointerDown={onGrab}
        onKeyDown={onKeyDown}
      >
        <PreparedStudioImage
          {...image}
          alt=""
          fill
          loading="eager"
          draggable={false}
          className="pointer-events-none object-cover object-top drop-shadow-[0_2px_3px_rgba(45,28,12,0.20)]"
          cutout={{ category: 'desk', left: geometry.left }}
        />
      </div>
      {onRemove && !hidden && (
        <button
          type="button"
          data-room-control=""
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          style={{ left: Math.max(4, 4 - geometry.left) }}
          className="pointer-events-none absolute top-1 z-10 flex size-7 items-center justify-center rounded-full bg-white/95 text-[#111111] opacity-0 shadow-md ring-1 ring-black/10 transition-opacity group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:outline-none [@media(pointer:coarse)]:pointer-events-auto [@media(pointer:coarse)]:opacity-100"
        >
          <CloseIcon className="size-4" />
        </button>
      )}
    </div>
  );
}
