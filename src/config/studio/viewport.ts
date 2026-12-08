export type StudioView = 'room' | 'desk';

// Match the desktop workspace's 1.25rem insets, 3.5rem header and .75rem gap.
export const studioCoverInsets = { horizontal: '2.5rem', vertical: '6.75rem' } as const;

// The Desk View camera frames the front cutout inside the projected stage.
export const deskViewFrameConfig = {
  widthFraction: 0.83,
  maxAspect: 1.7,
  bottomFraction: 0.3,
  topFraction: 0.25,
} as const;
