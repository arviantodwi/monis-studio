import type { MouseEvent, RefObject, SetStateAction } from 'react';
import type { Point } from '@/config/studio/desk-cutouts';
import type { AvailableDesk } from '@/config/studio/desks';
import { furnitureCatalog, type FurnitureItem } from '@/config/studio/furniture';
import type { CatalogProduct } from '@/lib/studio/catalog';
import { createWallPlacement } from '@/lib/studio/desk-placement';
import type { DragSession, RoomPlacement } from '@/lib/studio/drag';
import { furnitureSurface } from '@/lib/studio/furniture-placement';
import { initialDeskPosition, type StudioScene } from '@/lib/studio/scene';
import { removeSetupItem, type StudioSetup } from '@/lib/studio/setup';

export function useStudioPlacement({
  setup,
  setSetup,
  scene,
  hydrated,
  dragRef,
  suppressClickRef,
}: {
  setup: StudioSetup;
  setSetup: (update: SetStateAction<StudioSetup>) => void;
  scene: StudioScene;
  hydrated: boolean;
  dragRef: RefObject<DragSession | null>;
  suppressClickRef: RefObject<boolean>;
}) {
  function placeFurniture(item: FurnitureItem, position: Point) {
    setSetup((current) => ({
      ...current,
      furniture: { ...current.furniture, [item.category]: { id: item.id, ...position } },
    }));
  }

  function placeDesk(desk: AvailableDesk, requestedT?: number) {
    const wall = scene.room && createWallPlacement(desk.art, scene.room, scene.wide);
    if (!wall) return;
    const geometry = wall.geometry(requestedT ?? initialDeskPosition(scene, desk, wall));
    // If this move displaced the chair, keep the spot shown in the preview
    // even when the desk is moved away or removed later.
    setSetup((current) => {
      const seat = current.furniture.chair;
      const chair = seat && furnitureCatalog.find((item) => item.id === seat.id);
      const position =
        seat &&
        chair &&
        scene.floor &&
        furnitureSurface(chair, scene.floor, { art: desk.art, geometry })?.at(seat)?.position;
      return {
        desk: { id: desk.id, t: geometry.t },
        furniture:
          seat && position
            ? { ...current.furniture, chair: { ...seat, ...position } }
            : current.furniture,
      };
    });
  }

  function commitDrop(drop: RoomPlacement) {
    if (drop.kind === 'desk') placeDesk(drop.desk, drop.t);
    else placeFurniture(drop.item, drop.pose.position);
  }

  function isTileClick(event: MouseEvent) {
    if (!hydrated || dragRef.current) return false;
    if (event.detail !== 0 && suppressClickRef.current) {
      suppressClickRef.current = false;
      return false;
    }
    return true;
  }

  function selectProduct(event: MouseEvent, item: CatalogProduct) {
    if (!isTileClick(event)) return;
    if (!('category' in item)) {
      if (item.available && setup.desk?.id !== item.id) placeDesk(item);
      return;
    }
    if (!scene.floor || setup.furniture[item.category]?.id === item.id) return;
    const surface = scene.surfaceFor(item);
    const previous = scene.visibleFurniture.find((entry) => entry.item.category === item.category);
    const pose = surface?.at(previous?.pose.position ?? surface.defaultPosition);
    if (pose) placeFurniture(item, pose.position);
  }

  function removeFurniture(item: FurnitureItem) {
    if (dragRef.current) return;
    setSetup((current) => removeSetupItem(current, item.category));
    window.requestAnimationFrame(() =>
      (
        document.getElementById(`${item.id}-tile`) ??
        document.getElementById(`${item.category}-category`)
      )?.focus(),
    );
  }

  function removePlaced() {
    if (dragRef.current) return;
    const id = setup.desk?.id;
    const seat = scene.visibleFurniture.find((entry) => entry.item.category === 'chair');
    setSetup((current) => removeSetupItem(current, 'desk', seat?.pose.position));
    if (id) {
      const tile =
        document.getElementById(`${id}-tile`) ?? document.getElementById('desk-category');
      window.requestAnimationFrame(() => tile?.focus());
    }
  }

  return {
    placeFurniture,
    placeDesk,
    commitDrop,
    selectProduct,
    removeFurniture,
    removePlaced,
  };
}
