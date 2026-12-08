import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useRef, useState } from 'react';
import type { CartCategory } from '@/config/studio/cart';
import type { Theme } from '@/config/studio/studio-images';
import type { StudioView } from '@/config/studio/viewport';
import type { DragSession } from '@/lib/studio/drag';
import {
  hydratedAtom,
  resetStudioAtom,
  studioSetupAtom,
  themeAtom,
  viewAtom,
} from '@/state/studio/atoms';
import { useStudioDrag } from './use-studio-drag';
import { useStudioKeyboard } from './use-studio-keyboard';
import { useStudioMenu } from './use-studio-menu';
import { useStudioPlacement } from './use-studio-placement';
import { useStudioScene } from './use-studio-scene';
import { useStudioToast } from './use-studio-toast';
import { useStudioViewport } from './use-studio-viewport';

export function useStudioConfigurator() {
  const [setup, setSetup] = useAtom(studioSetupAtom);
  const [theme, setTheme] = useAtom(themeAtom);
  const [view, setView] = useAtom(viewAtom);
  const hydrated = useAtomValue(hydratedAtom);
  const resetStudio = useSetAtom(resetStudioAtom);
  const [openCategory, setOpenCategory] = useState<CartCategory | null>(null);
  const studioRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragSession | null>(null);
  const suppressClickRef = useRef(false);
  const { viewport, roomRef, controlsRef, catalogRef } = useStudioViewport();
  const room = viewport?.room ?? null;
  const stage = viewport?.stage ?? null;
  const wide = viewport?.wide ?? true;

  const baseScene = useStudioScene({ room, stage, wide, view, setup });
  const menu = useStudioMenu();
  const toast = useStudioToast();
  const placement = useStudioPlacement({
    setup,
    setSetup,
    scene: baseScene,
    hydrated,
    dragRef,
    suppressClickRef,
  });
  const drag = useStudioDrag({
    scene: baseScene,
    studioRef,
    roomRef,
    catalogRef,
    hydrated,
    dragRef,
    suppressClickRef,
    onDrop: placement.commitDrop,
  });
  const scene = useStudioScene({
    room,
    stage,
    wide,
    view,
    setup,
    drag: drag.drag,
    roomPreview: drag.roomPreview,
    scalePhase: drag.roomScale,
  });
  const keyboard = useStudioKeyboard({
    scene: baseScene,
    placeFurniture: placement.placeFurniture,
    placeDesk: placement.placeDesk,
    removeFurniture: placement.removeFurniture,
    removePlaced: placement.removePlaced,
    dragRef,
  });

  function chooseView(nextView: StudioView) {
    if (dragRef.current) return;
    setView(nextView);
    if (nextView === 'desk') setOpenCategory('desk');
  }

  function toggleLighting() {
    setTheme((current) => (current === 'day' ? 'night' : 'day'));
    menu.close();
  }

  function setThemeMode(nextTheme: Theme) {
    setTheme(nextTheme);
  }

  function resetSetup() {
    if (!hydrated || dragRef.current) return;
    resetStudio();
    setOpenCategory(null);
    menu.close();
    toast.showToast('Setup reset');
  }

  function toggleCategory(category: CartCategory) {
    if (!dragRef.current) setOpenCategory((current) => (current === category ? null : category));
  }

  return {
    theme,
    view,
    setup,
    hydrated,
    studioRef,
    roomRef,
    controlsRef,
    catalogRef,
    scene,
    openCategory,
    toggleCategory,
    menu,
    toast,
    drag,
    ...placement,
    ...keyboard,
    chooseView,
    toggleLighting,
    setThemeMode,
    resetSetup,
  };
}

export type StudioConfiguratorState = ReturnType<typeof useStudioConfigurator>;
