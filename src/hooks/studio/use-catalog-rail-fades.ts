import { useLayoutEffect, useRef, type RefObject } from 'react';

export function useCatalogRailFades(railRef: RefObject<HTMLDivElement | null>) {
  const contentRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const rail = railRef.current;
    const content = contentRef.current;
    if (!rail || !content) return;

    const updateFades = () => {
      const { scrollTop, scrollHeight, clientHeight } = rail;
      // scrollTop can be fractional while the two heights are rounded.
      rail.toggleAttribute('data-fade-top', scrollTop > 1);
      rail.toggleAttribute('data-fade-bottom', scrollHeight - clientHeight - scrollTop > 1);
    };

    updateFades();
    const observer = new ResizeObserver(updateFades);
    observer.observe(rail);
    observer.observe(content);
    rail.addEventListener('scroll', updateFades, { passive: true });
    return () => {
      observer.disconnect();
      rail.removeEventListener('scroll', updateFades);
    };
  }, [railRef]);

  return { contentRef };
}
