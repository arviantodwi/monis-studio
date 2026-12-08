import { useLayoutEffect, useRef, useState } from 'react';
import type { RoomSize } from '@/config/studio/desk-cutouts';
import { desktopQuery } from '@/config/viewport';

type StudioViewport = {
  room: RoomSize;
  stage: RoomSize & { left: number; top: number };
  wide: boolean;
};

export function useStudioViewport() {
  const [viewport, setViewport] = useState<StudioViewport | null>(null);
  const roomRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const catalogRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const element = roomRef.current;
    const controls = controlsRef.current;
    const catalog = catalogRef.current;
    if (!element || !controls || !catalog) return;
    const query = window.matchMedia(desktopQuery);
    const update = () => {
      const room = element.getBoundingClientRect();
      const bar = controls.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(element.parentElement!).columnGap) || 0;
      // The close-up fits below the lighting switch and stops before the catalog.
      const left = query.matches ? bar.left - room.left : 0;
      const right = query.matches
        ? catalog.getBoundingClientRect().left - room.left - gap
        : room.width;
      const top = bar.bottom - room.top + 8;
      setViewport({
        room: { width: room.width, height: room.height },
        wide: query.matches,
        stage: {
          left,
          top,
          width: Math.max(0, right - left),
          height: Math.max(0, room.height - top),
        },
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    observer.observe(controls);
    observer.observe(catalog);
    query.addEventListener('change', update);
    return () => {
      observer.disconnect();
      query.removeEventListener('change', update);
    };
  }, []);
  return { viewport, roomRef, controlsRef, catalogRef };
}
