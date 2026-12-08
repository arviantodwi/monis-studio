import { backdropImage, type Theme } from '@/config/studio/studio-images';
import { backdropPosition } from '@/lib/studio/desk-placement';
import { PreparedStudioImage } from './prepared-studio-image';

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
