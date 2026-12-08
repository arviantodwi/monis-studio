'use client';

import type { ReactNode } from 'react';
import { useDesktopViewport } from '@/hooks/use-desktop-viewport';

export function DesktopViewport({ children }: { children: ReactNode }) {
  const supported = useDesktopViewport();
  return <div className="desktop-viewport">{supported ? children : null}</div>;
}
