'use client';

import { useHeroHeadline } from '@/hooks/home/use-hero-headline';

export function HeroHeadline() {
  const { slotRef, probeRef, maskRef } = useHeroHeadline();

  return (
    <h1 className="hero-headline font-display leading-[0.98] font-medium tracking-[-0.04em] text-home-ink">
      <span className="sr-only">Find your signature chair, desk, monitor, or lamp.</span>
      <span aria-hidden="true" className="block">
        Find Your
      </span>
      <span aria-hidden="true" className="hero-pair block">
        <span className="font-serif text-[1.03em] leading-none font-normal tracking-[-0.015em] text-home-olive italic">
          Signature
        </span>
        <span ref={slotRef} className="hero-slot">
          {/* Hidden widest word reserves the slot width; the probe marks the shared baseline. */}
          <span className="hero-measure">
            Monitor
            <span ref={probeRef} className="hero-probe" />
          </span>
          <span ref={maskRef} className="hero-mask">
            <span className="hero-word">Chair</span>
          </span>
        </span>
      </span>
    </h1>
  );
}
