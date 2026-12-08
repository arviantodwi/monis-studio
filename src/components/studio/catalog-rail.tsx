import type { ReactNode, RefObject } from 'react';
import { useCatalogRailFades } from '@/hooks/studio/use-catalog-rail-fades';

export function CatalogRail({
  railRef,
  children,
}: {
  railRef: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const { contentRef } = useCatalogRailFades(railRef);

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
