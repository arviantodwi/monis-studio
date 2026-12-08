export const heroWords = ['Chair', 'Desk', 'Monitor', 'Lamp'];

// The name lifts in from below the mask, overshoots its baseline, then
// squash-and-stretches once around that baseline before the hold begins.
export const heroTiming = { holdMs: 2600, enterMs: 620, exitMs: 300 } as const;
export const heroLiftEasing = 'cubic-bezier(0.34, 0, 0.24, 1)';

export const heroEnterKeyframes: Keyframe[] = [
  { offset: 0, transform: 'translateY(1.55em) scaleY(1)', easing: heroLiftEasing },
  {
    offset: 300 / heroTiming.enterMs,
    transform: 'translateY(-0.2em) scaleY(1)',
    easing: 'cubic-bezier(0.48, 0, 0.8, 0.52)',
  },
  {
    offset: 410 / heroTiming.enterMs,
    transform: 'translateY(0) scaleY(1)',
    easing: 'cubic-bezier(0.18, 0.65, 0.4, 1)',
  },
  {
    offset: 460 / heroTiming.enterMs,
    transform: 'translateY(0) scaleY(0.93)',
    easing: 'cubic-bezier(0.32, 0, 0.25, 1)',
  },
  {
    offset: 540 / heroTiming.enterMs,
    transform: 'translateY(0) scaleY(1.07)',
    easing: 'cubic-bezier(0.4, 0, 0.4, 1)',
  },
  { offset: 1, transform: 'translateY(0) scaleY(1)' },
];

export const heroExitKeyframes: Keyframe[] = [
  { transform: 'translateY(0)' },
  { transform: 'translateY(-1.75em)' },
];
