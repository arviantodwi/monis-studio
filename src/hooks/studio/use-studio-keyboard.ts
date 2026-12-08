import type { KeyboardEvent, RefObject } from 'react';
import type { FurnitureItem } from '@/config/studio/furniture';
import type { DragSession } from '@/lib/studio/drag';
import type { FurniturePose } from '@/lib/studio/furniture-placement';
import type { StudioScene } from '@/lib/studio/scene';

export function useStudioKeyboard({
  scene,
  placeFurniture,
  placeDesk,
  removeFurniture,
  removePlaced,
  dragRef,
}: {
  scene: StudioScene;
  placeFurniture: (item: FurnitureItem, position: { x: number; y: number }) => void;
  placeDesk: (desk: NonNullable<StudioScene['placedDesk']>, t?: number) => void;
  removeFurniture: (item: FurnitureItem) => void;
  removePlaced: () => void;
  dragRef: RefObject<DragSession | null>;
}) {
  function moveFurnitureWithKeyboard(
    event: KeyboardEvent,
    item: FurnitureItem,
    pose: FurniturePose,
  ) {
    if (dragRef.current || !scene.floor) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      removeFurniture(item);
      return;
    }
    const surface = scene.surfaceFor(item);
    if (!surface) return;
    const step = event.shiftKey ? 0.1 : 0.025;
    const delta = { x: 0, y: 0 };
    switch (event.key) {
      case 'ArrowLeft':
        delta.x = -step;
        break;
      case 'ArrowRight':
        delta.x = step;
        break;
      case 'ArrowUp':
        delta.y = -step;
        break;
      case 'ArrowDown':
        delta.y = step;
        break;
      default:
        return;
    }
    event.preventDefault();
    const next = surface.nudge
      ? surface.nudge(pose, delta)
      : surface.at({ x: pose.position.x + delta.x, y: pose.position.y + delta.y });
    if (next) placeFurniture(item, next.position);
  }

  function moveWithKeyboard(event: KeyboardEvent) {
    if (!scene.placedDesk || !scene.placedGeometry || dragRef.current) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      removePlaced();
      return;
    }
    if (scene.deskView || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.06 : 0.02;
    const offset = event.key === 'ArrowRight' ? step : -step;
    placeDesk(scene.placedDesk, scene.placedGeometry.t + offset);
  }

  return { moveWithKeyboard, moveFurnitureWithKeyboard };
}
