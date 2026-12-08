import { useEffect, useState } from 'react';

export function useStudioMenu() {
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    if (!moreOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [moreOpen]);

  function toggle() {
    setMoreOpen((open) => !open);
  }

  function close() {
    setMoreOpen(false);
  }

  return { moreOpen, toggle, close };
}
