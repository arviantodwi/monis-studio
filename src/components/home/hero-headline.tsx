'use client';

import { useEffect, useRef } from 'react';

const WORDS = ['Chair', 'Desk', 'Monitor', 'Lamp'];

// The name lifts in from below the mask, overshoots its baseline, then
// squash-and-stretches once around that baseline before the hold begins.
const HOLD_MS = 2600;
const ENTER_MS = 620;
const EXIT_MS = 300;
const LIFT = 'cubic-bezier(0.34, 0, 0.24, 1)';

const ENTER_KEYFRAMES: Keyframe[] = [
  { offset: 0, transform: 'translateY(1.55em) scaleY(1)', easing: LIFT },
  {
    offset: 300 / ENTER_MS,
    transform: 'translateY(-0.2em) scaleY(1)',
    easing: 'cubic-bezier(0.48, 0, 0.8, 0.52)',
  },
  {
    offset: 410 / ENTER_MS,
    transform: 'translateY(0) scaleY(1)',
    easing: 'cubic-bezier(0.18, 0.65, 0.4, 1)',
  },
  {
    offset: 460 / ENTER_MS,
    transform: 'translateY(0) scaleY(0.93)',
    easing: 'cubic-bezier(0.32, 0, 0.25, 1)',
  },
  {
    offset: 540 / ENTER_MS,
    transform: 'translateY(0) scaleY(1.07)',
    easing: 'cubic-bezier(0.4, 0, 0.4, 1)',
  },
  { offset: 1, transform: 'translateY(0) scaleY(1)' },
];

const EXIT_KEYFRAMES: Keyframe[] = [
  { transform: 'translateY(0)' },
  { transform: 'translateY(-1.75em)' },
];

export function HeroHeadline() {
  const slotRef = useRef<HTMLSpanElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const maskRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const slot = slotRef.current;
    const probe = probeRef.current;
    const mask = maskRef.current;
    const initialWord = mask?.firstElementChild;
    if (!slot || !probe || !mask || !initialWord) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    let timer: number | undefined;
    let active: { enter: Animation; exit: Animation } | null = null;

    // The zero-size probe sits at the measure layer's text baseline, which is
    // the baseline every rendered word shares with "Signature".
    const measureBaseline = () => {
      const baseline = probe.getBoundingClientRect().top - slot.getBoundingClientRect().top;
      slot.style.setProperty('--hero-baseline', `${baseline}px`);
    };

    const spawn = (text: string) => {
      const node = document.createElement('span');
      node.className = 'hero-word';
      node.textContent = text;
      return node;
    };

    const reset = () => {
      if (active) {
        active.enter.onfinish = null;
        active.enter.cancel();
        active.exit.cancel();
        active = null;
      }
      index = 0;
      mask.replaceChildren(initialWord);
    };

    const schedule = () => {
      window.clearTimeout(timer);
      if (!reduced.matches && !active && !document.hidden) {
        timer = window.setTimeout(advance, HOLD_MS);
      }
    };

    const advance = () => {
      if (active || reduced.matches || document.hidden) return;
      const target = (index + 1) % WORDS.length;
      const incoming = spawn(WORDS[target]);
      const outgoing = mask.firstElementChild;

      const settle = () => {
        index = target;
        schedule();
      };

      if (!(outgoing instanceof HTMLElement) || typeof incoming.animate !== 'function') {
        mask.replaceChildren(incoming);
        settle();
        return;
      }

      mask.append(incoming);
      const exit = outgoing.animate(EXIT_KEYFRAMES, {
        duration: EXIT_MS,
        easing: LIFT,
        fill: 'both',
      });

      const enter = incoming.animate(ENTER_KEYFRAMES, {
        duration: ENTER_MS,
        fill: 'both',
      });
      active = { enter, exit };
      enter.onfinish = () => {
        if (!active || active.enter !== enter) return;
        active = null;
        outgoing.remove();
        exit.cancel();
        enter.cancel();
        settle();
      };
    };

    const onReducedChange = () => {
      reset();
      schedule();
    };
    measureBaseline();
    const observer = new ResizeObserver(measureBaseline);
    observer.observe(slot);
    document.fonts?.ready.then(measureBaseline);
    reduced.addEventListener('change', onReducedChange);
    document.addEventListener('visibilitychange', schedule);
    schedule();

    return () => {
      window.clearTimeout(timer);
      reset();
      observer.disconnect();
      reduced.removeEventListener('change', onReducedChange);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, []);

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
