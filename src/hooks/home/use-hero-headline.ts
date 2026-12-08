import { useEffect, useRef } from 'react';
import {
  heroEnterKeyframes,
  heroExitKeyframes,
  heroLiftEasing,
  heroTiming,
  heroWords,
} from '@/config/home/hero';

export function useHeroHeadline() {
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
        timer = window.setTimeout(advance, heroTiming.holdMs);
      }
    };

    const advance = () => {
      if (active || reduced.matches || document.hidden) return;
      const target = (index + 1) % heroWords.length;
      const incoming = spawn(heroWords[target]);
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
      const exit = outgoing.animate(heroExitKeyframes, {
        duration: heroTiming.exitMs,
        easing: heroLiftEasing,
        fill: 'both',
      });

      const enter = incoming.animate(heroEnterKeyframes, {
        duration: heroTiming.enterMs,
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

  return { slotRef, probeRef, maskRef };
}
