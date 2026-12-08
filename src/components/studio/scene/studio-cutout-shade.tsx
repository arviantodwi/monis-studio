import type { Cutout } from '@/lib/studio/cutout-shade';
import { useStudioCutoutShade } from '@/hooks/studio/use-studio-cutout-shade';

export function StudioCutoutShade({
  cutout,
  decoded,
  src,
}: {
  cutout: Cutout;
  decoded?: HTMLImageElement | null;
  src: string;
}) {
  const { canvasRef } = useStudioCutoutShade({ cutout, decoded, src });

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-cutout-shade={cutout.category}
      className={`pointer-events-none absolute inset-0 h-full w-full ${cutout.category === 'desk' ? 'object-cover object-top' : 'object-contain'}`}
    />
  );
}
