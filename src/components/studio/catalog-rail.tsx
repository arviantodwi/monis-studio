import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';

export function CatalogRail({
  railRef,
  children,
}: {
  railRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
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

  return (
    <div
      ref={railRef}
      className="studio-scroll relative z-20 p-3 lg:pointer-events-none lg:col-start-3 lg:row-start-1 lg:max-h-full lg:min-h-0 lg:self-start lg:overflow-y-auto lg:overscroll-y-contain lg:p-0"
    >
      <div ref={contentRef} className="flex flex-col gap-2 lg:[&>*]:pointer-events-auto">
        {children}
      </div>
    </div>
  );
}
