import { useEffect, useEffectEvent, useLayoutEffect, useState, type RefObject } from 'react';
import {
  catalogDropAreas,
  grabCatalogPhoto,
  movePreview,
  restoreCatalogPhoto,
  type DragSession,
  type PointerSample,
  type PreviewLayers,
  type RoomPlacement,
} from '@/lib/studio/drag';
import { computePlacement, type StudioScene } from '@/lib/studio/scene';
import type { AvailableDesk, Desk } from '@/config/studio/desks';
import type { FurnitureItem } from '@/config/studio/furniture';

export function useStudioDrag({
  scene,
  studioRef,
  roomRef,
  catalogRef,
  hydrated,
  dragRef,
  suppressClickRef,
  onDrop,
}: {
  scene: StudioScene;
  studioRef: RefObject<HTMLDivElement | null>;
  roomRef: RefObject<HTMLDivElement | null>;
  catalogRef: RefObject<HTMLDivElement | null>;
  hydrated: boolean;
  dragRef: RefObject<DragSession | null>;
  suppressClickRef: RefObject<boolean>;
  onDrop: (placement: RoomPlacement) => void;
}) {
  const [layers, setLayers] = useState<PreviewLayers | null>(null);
  const preview = layers?.active;
  const leaving = layers?.leaving;
  const drag = preview?.kind === 'room' ? preview.placement : null;
  const roomPreview = leaving?.kind === 'room' ? leaving.placement : drag;
  const photo = preview?.kind === 'photo' ? preview : leaving?.kind === 'photo' ? leaving : null;
  const roomScale: 'in' | 'out' | undefined = leaving
    ? leaving.kind === 'room'
      ? 'out'
      : 'in'
    : undefined;
  const liftedId = preview?.kind === 'photo' ? preview.grab.product.id : preview?.liftedId;

  useLayoutEffect(() => {
    if (!leaving) return;
    const node = studioRef.current?.querySelector('[data-preview-scale="out"]');
    const exit = node
      ?.getAnimations()
      .find(
        (animation) =>
          'transitionProperty' in animation && animation.transitionProperty === 'scale',
      );
    let watching = true;
    const remove = () => {
      if (watching)
        setLayers((current) =>
          current?.leaving === leaving ? { active: current.active } : current,
        );
    };
    // A fast reversal can shorten the exit; reduced motion can skip or cancel it.
    if (exit) void exit.finished.then(remove, remove);
    else remove();
    return () => {
      watching = false;
    };
  }, [leaving]);

  const previewAt = useEffectEvent((event: PointerEvent, session: DragSession): PointerSample => {
    const point = { x: event.clientX, y: event.clientY };
    const room = roomRef.current;
    const rect = room?.getBoundingClientRect();
    const rail = session.photo && catalogRef.current?.getBoundingClientRect();
    const dropAreas = rect && rail && catalogDropAreas(rect, rail, point);
    if (session.photo) {
      const hit = document.elementFromPoint(point.x, point.y);
      if (!dropAreas?.length || !room?.contains(hit) || hit?.closest('[data-room-control]')) {
        return { active: { kind: 'photo', grab: session.photo, point }, point };
      }
    }
    return {
      active: {
        kind: 'room',
        placement: rect ? computePlacement(scene, session, event, rect) : null,
        liftedId: session.photo?.product.id,
      },
      dropAreas,
      point,
    };
  });

  const commitDrop = useEffectEvent((drop: RoomPlacement) => onDrop(drop));

  useEffect(() => {
    const finish = (session: DragSession) => {
      dragRef.current = null;
      setLayers(null);
      document.body.style.cursor = '';
      if (session.target.hasPointerCapture(session.pointerId)) {
        session.target.releasePointerCapture(session.pointerId);
      }
    };

    const move = (event: PointerEvent) => {
      const state = dragRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      if (
        !state.moved &&
        Math.hypot(event.clientX - state.start.x, event.clientY - state.start.y) < 5
      ) {
        return;
      }
      state.moved = true;
      suppressClickRef.current = true;
      const sample = previewAt(event, state);
      document.body.style.cursor =
        sample.active.kind === 'photo' || sample.active.placement?.valid
          ? 'grabbing'
          : 'not-allowed';
      setLayers((current) => movePreview(current, sample, state));
    };

    const up = (event: PointerEvent) => {
      const state = dragRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      if (
        state.moved ||
        Math.hypot(event.clientX - state.start.x, event.clientY - state.start.y) >= 5
      ) {
        suppressClickRef.current = true;
        const { active: next } = previewAt(event, state);
        if (next.kind === 'photo') restoreCatalogPhoto(next.grab);
        else if (next.placement?.valid) commitDrop(next.placement);
      }
      finish(state);
    };

    const cancel = () => {
      if (!dragRef.current) return;
      suppressClickRef.current = true;
      finish(dragRef.current);
    };
    const cancelPointer = (event: PointerEvent) => {
      if (event.pointerId === dragRef.current?.pointerId) cancel();
    };
    const lostCapture = (event: PointerEvent) => {
      const target = dragRef.current?.target;
      if (target && (event.target === target || !target.isConnected)) cancelPointer(event);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancel();
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancelPointer);
    window.addEventListener('lostpointercapture', lostCapture);
    window.addEventListener('blur', cancel);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancelPointer);
      window.removeEventListener('lostpointercapture', lostCapture);
      window.removeEventListener('blur', cancel);
      window.removeEventListener('keydown', key);
      cancel();
    };
  }, []);

  function startDrag(
    event: React.PointerEvent<HTMLElement>,
    subject:
      | { kind: 'desk'; desk: AvailableDesk; grabX?: number }
      | { kind: 'furniture'; item: FurnitureItem; offset: { x: number; y: number } },
    source: DragSession['source'],
  ) {
    if (!hydrated || dragRef.current || !event.isPrimary || event.button !== 0) return;
    suppressClickRef.current = false;
    setLayers(null);
    const start = { x: event.clientX, y: event.clientY };
    const product = subject.kind === 'desk' ? subject.desk : subject.item;
    dragRef.current = {
      ...subject,
      source,
      photo:
        source === 'catalog' ? grabCatalogPhoto(event.currentTarget, product, start) : undefined,
      pointerId: event.pointerId,
      target: event.currentTarget,
      start,
      moved: false,
    };
    if (event.nativeEvent.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
    document.body.style.cursor = 'grabbing';
  }

  function beginDrag(
    event: React.PointerEvent<HTMLElement>,
    desk: Desk,
    source: DragSession['source'],
  ) {
    if (!desk.available) return;
    let grabX: number | undefined;
    if (source === 'placed') {
      const room = roomRef.current?.getBoundingClientRect();
      if (desk.id !== scene.setup.desk?.id || !scene.placedGeometry || !room) return;
      grabX =
        ((event.clientX - room.left - scene.placedGeometry.left) / scene.placedGeometry.width) *
        desk.art.width;
    }
    startDrag(event, { kind: 'desk', desk, grabX }, source);
  }

  function beginFurnitureDrag(
    event: React.PointerEvent<HTMLElement>,
    item: FurnitureItem,
    source: DragSession['source'],
  ) {
    if (!scene.floor || (item.category !== 'chair' && !scene.supportingDesk)) return;
    let offset = { x: 0, y: 0 };
    if (source === 'placed') {
      const room = roomRef.current?.getBoundingClientRect();
      const piece = scene.visibleFurniture.find((entry) => entry.item.id === item.id);
      if (!room || !piece) return;
      offset = {
        x: event.clientX - room.left - piece.pose.contact.x,
        y: event.clientY - room.top - piece.pose.contact.y,
      };
    }
    startDrag(event, { kind: 'furniture', item, offset }, source);
  }

  return {
    layers,
    preview,
    leaving,
    drag,
    roomPreview,
    photo,
    roomScale,
    liftedId,
    dragRef,
    suppressClickRef,
    beginDrag,
    beginFurnitureDrag,
  };
}
