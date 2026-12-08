'use client';

import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { MoreVerticalIcon, MoonIcon, SunIcon } from '@/components/icons';
import type { CartCategory } from '@/config/studio/cart';
import { availableDeskCutouts, type AvailableDesk, type Desk } from '@/config/studio/desks';
import { furnitureCatalog, type FurnitureItem } from '@/config/studio/furniture';
import { placedDeskImage } from '@/config/studio/studio-images';
import { availableDesk, type CatalogProduct } from '@/lib/studio/catalog';
import {
  createRoomFloor,
  createWallPlacement,
  wallSwitchBounds,
  type Point,
} from '@/lib/studio/desk-placement';
import {
  deskViewFrame,
  deskViewSurface,
  frontDeskGeometry,
} from '@/lib/studio/desk-view-placement';
import {
  facesAway,
  furnitureSurface,
  type FurniturePose,
  type SupportingDesk,
} from '@/lib/studio/furniture-placement';
import { removeSetupItem } from '@/lib/studio/setup';
import {
  hydratedAtom,
  resetStudioAtom,
  studioSetupAtom,
  themeAtom,
  viewAtom,
} from '@/state/studio/atoms';
import { useStudioViewport } from '@/hooks/studio/use-studio-viewport';
import {
  catalogDropAreas,
  FloatingCatalogPhoto,
  grabCatalogPhoto,
  restoreCatalogPhoto,
  workspaceEntryPoint,
  type CatalogPhotoPreview,
} from './catalog-drag-photo';
import { CatalogRail } from './catalog-rail';
import { PlacedFurniture } from './room-furniture';
import { StudioCartPreview } from './studio-cart-preview';
import { StudioCatalog } from './studio-catalog';
import { StudioLightContext } from '@/state/studio/studio-light-context';
import { PlacedDeskPiece, StudioBackdrop, studioLights } from './studio-scene';
import { StudioTopbar } from './studio-topbar';

type DragSubject =
  | { kind: 'desk'; desk: AvailableDesk; grabX?: number }
  | { kind: 'furniture'; item: FurnitureItem; offset: Point };
type DragSession = DragSubject & {
  source: 'catalog' | 'placed';
  photo?: CatalogPhotoPreview['grab'];
  pointerId: number;
  target: HTMLElement;
  start: Point;
  moved: boolean;
};
type RoomPlacement = (
  | { kind: 'desk'; desk: AvailableDesk; t: number }
  | { kind: 'furniture'; item: FurnitureItem; pose: FurniturePose }
) & {
  source: DragSession['source'];
  valid: boolean;
};
type DragPreview =
  | CatalogPhotoPreview
  | { kind: 'room'; placement: RoomPlacement | null; liftedId?: CatalogProduct['id'] };
type PreviewLayers = { active: DragPreview; leaving?: DragPreview };
type PointerSample = {
  active: DragPreview;
  point: Point;
  dropAreas?: ReturnType<typeof catalogDropAreas>;
};

function movePreview(
  current: PreviewLayers | null,
  { active, point, dropAreas }: PointerSample,
  session: DragSession,
): PreviewLayers {
  const previous = current?.active;
  if (previous?.kind === active.kind) return { active, leaving: current?.leaving };
  if (active.kind === 'photo') {
    return {
      active,
      leaving: previous?.kind === 'room' && previous.placement ? previous : undefined,
    };
  }
  if (!active.placement || !session.photo || !dropAreas) return { active };
  const from = previous?.kind === 'photo' ? previous.point : session.start;
  return {
    active,
    leaving: {
      kind: 'photo',
      grab: session.photo,
      point: workspaceEntryPoint(from, point, dropAreas),
    },
  };
}

export default function StudioConfigurator() {
  const [setup, setSetup] = useAtom(studioSetupAtom);
  const [theme, setTheme] = useAtom(themeAtom);
  const [view, setView] = useAtom(viewAtom);
  const hydrated = useAtomValue(hydratedAtom);
  const resetStudio = useSetAtom(resetStudioAtom);
  const { desk: placed, furniture } = setup;
  const [openCategory, setOpenCategory] = useState<CartCategory | null>(null);
  const studioRef = useRef<HTMLDivElement>(null);
  const [layers, setLayers] = useState<PreviewLayers | null>(null);
  const preview = layers?.active;
  const leaving = layers?.leaving;
  const drag = preview?.kind === 'room' ? preview.placement : null;
  const roomPreview = leaving?.kind === 'room' ? leaving.placement : drag;
  const photo = preview?.kind === 'photo' ? preview : leaving?.kind === 'photo' ? leaving : null;
  const roomScale = leaving && (leaving.kind === 'room' ? 'out' : 'in');
  const liftedId = preview?.kind === 'photo' ? preview.grab.product.id : preview?.liftedId;
  const { viewport, roomRef, controlsRef, catalogRef } = useStudioViewport();
  const [moreOpen, setMoreOpen] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | null>(null);
  const dragRef = useRef<DragSession | null>(null);
  const suppressClickRef = useRef(false);

  const deskView = view === 'desk';
  const wide = viewport?.wide ?? true;
  const roomSize = viewport?.room;
  const wallSwitch = !deskView && roomSize ? wallSwitchBounds(roomSize, wide) : null;
  const deskFrame = viewport ? deskViewFrame(viewport.stage) : null;
  const frame = deskView ? deskFrame : null;
  const placedDesk = placed && availableDesk(placed.id);
  const placedWall = placedDesk && roomSize && createWallPlacement(placedDesk.art, roomSize, wide);
  const placedGeometry = placed && placedWall?.geometry(placed.t);
  const floor = roomSize && createRoomFloor(roomSize, wide, availableDeskCutouts);
  const supportingDesk =
    placedDesk && placedGeometry ? { art: placedDesk.art, geometry: placedGeometry } : null;
  const deskDrag = drag?.kind === 'desk' ? drag : null;
  const deskPreview = roomPreview?.kind === 'desk' ? roomPreview : null;
  const previewGeometry =
    deskPreview &&
    roomSize &&
    createWallPlacement(deskPreview.desk.art, roomSize, wide)?.geometry(deskPreview.t);
  const visibleSupport =
    deskDrag?.valid && previewGeometry
      ? { art: deskDrag.desk.art, geometry: previewGeometry }
      : supportingDesk;
  function surfaceFor(
    item: FurnitureItem,
    support: SupportingDesk | null = supportingDesk,
    cameraFrame = frame,
  ) {
    if (!floor) return null;
    return cameraFrame
      ? deskViewSurface(item, floor, support, cameraFrame, furniture.chair)
      : furnitureSurface(item, floor, support);
  }
  function projectFurniture(support: SupportingDesk | null, cameraFrame: typeof frame) {
    return furnitureCatalog
      .flatMap((item) => {
        const selected = furniture[item.category];
        if (selected?.id !== item.id) return [];
        const pose = surfaceFor(item, support, cameraFrame)?.at(selected);
        return pose ? [{ item, pose }] : [];
      })
      .sort((a, b) => a.pose.contact.y - b.pose.contact.y);
  }
  const cameraFurniture = {
    room: projectFurniture(deskView ? supportingDesk : visibleSupport, null),
    desk: projectFurniture(deskView ? visibleSupport : supportingDesk, deskFrame),
  };
  const visibleFurniture = cameraFurniture[view];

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

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!moreOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [moreOpen]);

  function initialDeskPosition(
    desk: AvailableDesk,
    wall: NonNullable<ReturnType<typeof createWallPlacement>>,
  ) {
    if (placedGeometry) return placedGeometry.t;
    if (!viewport?.wide) return 0.5;
    // Keep a newly selected desk clear of the rail without shrinking it or
    // restricting where the user can drag it along the photographed wall.
    const clearRight = viewport.stage.left + viewport.stage.width;
    return Math.min(0.5, wall.positionAtX(clearRight, desk.art.width));
  }

  function computePlacement(
    event: PointerEvent,
    session: DragSession,
    rect: DOMRect,
  ): RoomPlacement | null {
    const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    const { source } = session;
    if (session.kind === 'desk') {
      const wall = createWallPlacement(session.desk.art, rect, wide);
      if (!wall) return null;
      return {
        kind: 'desk',
        desk: session.desk,
        source,
        t: frame
          ? wall.geometry(initialDeskPosition(session.desk, wall)).t
          : wall.positionAtX(point.x, session.grabX),
        valid: true,
      };
    }
    const surface = surfaceFor(session.item);
    if (!surface) return null;
    // A chair parked past the desk can share a visible end stop. A purely
    // vertical drag of that backrest must not rewrite its room position.
    const stationarySeat =
      frame &&
      source === 'placed' &&
      session.item.category === 'chair' &&
      event.clientX === session.start.x &&
      furniture.chair;
    const pose = stationarySeat
      ? surface.at(stationarySeat)
      : surface.atContact({
          x: point.x - session.offset.x,
          y: point.y - session.offset.y,
        });
    return (
      pose && {
        kind: 'furniture',
        item: session.item,
        source,
        pose,
        // The workspace receives the drop; the snapped base must fit its surface.
        valid: source === 'placed' || surface.accepts(pose.contact),
      }
    );
  }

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
        placement: rect ? computePlacement(event, session, rect) : null,
        liftedId: session.photo?.product.id,
      },
      dropAreas,
      point,
    };
  });

  function placeFurniture(item: FurnitureItem, position: Point) {
    setSetup((current) => ({
      ...current,
      furniture: { ...current.furniture, [item.category]: { id: item.id, ...position } },
    }));
  }

  function placeDesk(desk: AvailableDesk, requestedT?: number) {
    const wall = roomSize && createWallPlacement(desk.art, roomSize, wide);
    if (!wall) return;
    const geometry = wall.geometry(requestedT ?? initialDeskPosition(desk, wall));
    // If this move displaced the chair, keep the spot shown in the preview
    // even when the desk is moved away or removed later.
    setSetup((current) => {
      const seat = current.furniture.chair;
      const chair = seat && furnitureCatalog.find((item) => item.id === seat.id);
      const position =
        seat &&
        chair &&
        floor &&
        furnitureSurface(chair, floor, { art: desk.art, geometry })?.at(seat)?.position;
      return {
        desk: { id: desk.id, t: geometry.t },
        furniture:
          seat && position
            ? { ...current.furniture, chair: { ...seat, ...position } }
            : current.furniture,
      };
    });
  }

  const commitDrop = useEffectEvent((drop: RoomPlacement) => {
    if (drop.kind === 'desk') placeDesk(drop.desk, drop.t);
    else placeFurniture(drop.item, drop.pose.position);
  });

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

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  }

  function startDrag(
    event: React.PointerEvent<HTMLElement>,
    subject: DragSubject,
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
      if (desk.id !== placed?.id || !placedGeometry || !room) return;
      grabX =
        ((event.clientX - room.left - placedGeometry.left) / placedGeometry.width) * desk.art.width;
    }
    startDrag(event, { kind: 'desk', desk, grabX }, source);
  }

  function beginFurnitureDrag(
    event: React.PointerEvent<HTMLElement>,
    item: FurnitureItem,
    source: DragSession['source'],
  ) {
    if (!floor || (item.category !== 'chair' && !supportingDesk)) return;
    let offset = { x: 0, y: 0 };
    if (source === 'placed') {
      const room = roomRef.current?.getBoundingClientRect();
      const piece = visibleFurniture.find((entry) => entry.item.id === item.id);
      if (!room || !piece) return;
      offset = {
        x: event.clientX - room.left - piece.pose.contact.x,
        y: event.clientY - room.top - piece.pose.contact.y,
      };
    }
    startDrag(event, { kind: 'furniture', item, offset }, source);
  }

  function isTileClick(event: React.MouseEvent) {
    if (!hydrated || dragRef.current) return false;
    if (event.detail !== 0 && suppressClickRef.current) {
      suppressClickRef.current = false;
      return false;
    }
    return true;
  }

  function selectProduct(event: React.MouseEvent, item: CatalogProduct) {
    if (!isTileClick(event)) return;
    if (!('category' in item)) {
      if (item.available && placed?.id !== item.id) placeDesk(item);
      return;
    }
    if (!floor || furniture[item.category]?.id === item.id) return;
    const surface = surfaceFor(item);
    const previous = visibleFurniture.find((entry) => entry.item.category === item.category);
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

  function moveFurnitureWithKeyboard(
    event: React.KeyboardEvent,
    item: FurnitureItem,
    pose: FurniturePose,
  ) {
    if (dragRef.current || !floor) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      removeFurniture(item);
      return;
    }
    const surface = surfaceFor(item);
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

  function removePlaced() {
    if (dragRef.current) return;
    const id = placed?.id;
    const seat = visibleFurniture.find((entry) => entry.item.category === 'chair');
    setSetup((current) => removeSetupItem(current, 'desk', seat?.pose.position));
    if (id) {
      const tile =
        document.getElementById(`${id}-tile`) ?? document.getElementById('desk-category');
      window.requestAnimationFrame(() => tile?.focus());
    }
  }

  function moveWithKeyboard(event: React.KeyboardEvent) {
    if (!placedDesk || !placedGeometry || dragRef.current) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      removePlaced();
      return;
    }
    if (deskView || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    const step = event.shiftKey ? 0.06 : 0.02;
    const offset = event.key === 'ArrowRight' ? step : -step;
    placeDesk(placedDesk, placedGeometry.t + offset);
  }

  function chooseView(nextView: typeof view) {
    if (dragRef.current) return;
    setView(nextView);
    if (nextView === 'desk') setOpenCategory('desk');
  }

  function toggleLighting() {
    setTheme((current) => (current === 'day' ? 'night' : 'day'));
    setMoreOpen(false);
  }

  function resetSetup() {
    if (!hydrated || dragRef.current) return;
    resetStudio();
    setOpenCategory(null);
    setMoreOpen(false);
    showToast('Setup reset');
  }

  function renderCamera(camera: typeof view) {
    const active = camera === view;
    const front = camera === 'desk';
    const cameraFrame = front ? deskFrame : null;
    const support = active ? visibleSupport : supportingDesk;
    const pieces = cameraFurniture[camera];
    const deskCenterX = support
      ? (cameraFrame?.center ?? support.geometry.left + support.geometry.width / 2)
      : undefined;
    const monitorContactX =
      active &&
      drag?.kind === 'furniture' &&
      drag.item.category === 'monitor' &&
      (drag.valid || drag.source === 'placed')
        ? drag.pose.contact.x
        : pieces.find(({ item }) => item.category === 'monitor')?.pose.contact.x;
    return (
      <StudioLightContext.Provider
        key={camera}
        value={roomSize ? studioLights(roomSize, front, wide) : null}
      >
        <div
          data-studio-camera={camera}
          inert={!active}
          aria-hidden={!active || undefined}
          className={`absolute inset-0 isolate ${active ? '' : 'invisible'}`}
        >
          <StudioBackdrop deskView={front} theme={theme} wide={wide} />
          {active && wallSwitch && (
            <button
              type="button"
              role="switch"
              aria-label="Night lighting"
              aria-checked={theme === 'night'}
              data-room-control=""
              onClick={toggleLighting}
              style={wallSwitch}
              className="absolute cursor-pointer rounded-sm bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-ink"
            />
          )}
          {placedDesk && placedGeometry && (
            <PlacedDeskPiece
              name={placedDesk.name}
              image={placedDeskImage(placedDesk.art, front)}
              geometry={
                cameraFrame
                  ? frontDeskGeometry(placedDesk.art.front, cameraFrame, placedGeometry.t)
                  : placedGeometry
              }
              hidden={active && (deskDrag?.source === 'placed' || (front && deskDrag?.valid))}
              onGrab={front ? undefined : (event) => beginDrag(event, placedDesk, 'placed')}
              onKeyDown={moveWithKeyboard}
              onRemove={removePlaced}
            />
          )}
          {active && deskPreview && previewGeometry && (
            <PlacedDeskPiece
              name={deskPreview.desk.name}
              image={placedDeskImage(deskPreview.desk.art, front)}
              geometry={
                cameraFrame
                  ? frontDeskGeometry(deskPreview.desk.art.front, cameraFrame, previewGeometry.t)
                  : previewGeometry
              }
              preview={deskPreview.valid ? 'valid' : 'invalid'}
              scalePhase={roomScale}
            />
          )}
          {pieces.map(({ item, pose }) => (
            <PlacedFurniture
              key={item.category}
              item={item}
              pose={pose}
              deskView={front}
              flipped={facesAway(item.category, pose.contact.x, deskCenterX, monitorContactX)}
              hidden={
                active &&
                drag?.kind === 'furniture' &&
                drag.item.category === item.category &&
                (drag.source === 'placed' || drag.valid)
              }
              onGrab={(event, piece) => beginFurnitureDrag(event, piece, 'placed')}
              onKeyDown={moveFurnitureWithKeyboard}
              onRemove={removeFurniture}
            />
          ))}
          {active && roomPreview?.kind === 'furniture' && (
            <PlacedFurniture
              item={roomPreview.item}
              pose={roomPreview.pose}
              deskView={front}
              preview={roomPreview.valid ? 'valid' : 'invalid'}
              scalePhase={roomScale}
              flipped={facesAway(
                roomPreview.item.category,
                roomPreview.pose.contact.x,
                deskCenterX,
                monitorContactX,
              )}
            />
          )}
        </div>
      </StudioLightContext.Provider>
    );
  }

  return (
    <div
      ref={studioRef}
      data-theme={theme}
      className="studio-theme studio-reveal flex min-h-svh flex-col gap-3 bg-studio-page p-3 text-studio-ink transition-colors duration-500 sm:p-4 lg:h-svh lg:overflow-hidden lg:p-5"
    >
      <StudioTopbar
        theme={theme}
        logoHref="/"
        center={
          <>
            <button
              type="button"
              onClick={() => chooseView('room')}
              aria-pressed={view === 'room'}
              className={`h-[38px] rounded-2xl px-[18px] text-[15px] transition-colors ${
                view === 'room'
                  ? 'bg-studio-choice font-semibold text-studio-choice-ink'
                  : 'text-studio-soft hover:text-studio-ink'
              }`}
            >
              Room View
            </button>
            <button
              type="button"
              onClick={() => chooseView('desk')}
              aria-pressed={view === 'desk'}
              className={`h-[38px] rounded-2xl px-[18px] text-[15px] transition-colors md:h-10 md:rounded-[20px] ${
                view === 'desk'
                  ? 'bg-studio-choice font-semibold text-studio-choice-ink'
                  : 'text-studio-soft hover:text-studio-ink'
              }`}
            >
              Desk View
            </button>
          </>
        }
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((open) => !open)}
            aria-expanded={moreOpen}
            aria-controls="studio-options"
            aria-label="More options"
            className="flex h-[38px] w-10 items-center justify-center rounded-2xl bg-studio-control text-studio-control-ink transition-colors hover:bg-studio-ink/10 focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <MoreVerticalIcon className="size-5" />
          </button>

          {moreOpen ? (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close options"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setMoreOpen(false)}
              />
              <div
                id="studio-options"
                className="absolute top-[calc(100%+8px)] right-0 z-50 w-52 rounded-2xl border border-studio-border bg-studio-bar p-1.5 shadow-xl"
              >
                <button
                  type="button"
                  onClick={resetSetup}
                  className="w-full rounded-xl px-3 py-2 text-left text-sm text-studio-ink transition-colors hover:bg-studio-ink/5"
                >
                  Reset setup
                </button>
              </div>
            </>
          ) : null}
        </div>
      </StudioTopbar>

      <main className="relative flex flex-1 flex-col overflow-hidden rounded-[24px] bg-studio-main transition-colors duration-500 lg:grid lg:min-h-0 lg:grid-cols-[184px_minmax(0,1fr)_288px] lg:grid-rows-[minmax(0,1fr)_auto] lg:items-stretch lg:gap-x-4 lg:gap-y-2 lg:p-4">
        <h1 className="sr-only">monis Studio workspace configurator</h1>
        <div
          ref={roomRef}
          data-studio-view={view}
          className="absolute inset-x-0 top-0 h-[44svh] min-h-(--studio-room-min-height) overflow-hidden lg:inset-0 lg:h-auto lg:min-h-0"
        >
          <span id="studio-desk-keys" className="sr-only">
            {deskView
              ? 'Use Room View to move the desk along the wall.'
              : 'Drag along the wall or use the left and right arrow keys.'}{' '}
            Press Delete to remove the desk.
          </span>
          <span id="studio-furniture-keys" className="sr-only">
            Drag or use the arrow keys to move. Hold Shift for a larger step. Press Delete to
            remove.
            {deskView &&
              ' In Desk View the backrest moves left and right; change chair depth in Room View.'}
          </span>
          {(['room', 'desk'] as const).map(renderCamera)}
        </div>

        <div className="h-[44svh] min-h-(--studio-room-min-height) shrink-0 lg:hidden" />

        <div
          ref={controlsRef}
          className="pointer-events-none absolute top-4 right-4 left-4 z-20 flex flex-wrap items-center justify-between gap-2 lg:static lg:col-start-1 lg:flex lg:flex-col lg:items-start lg:justify-start lg:gap-2.5 lg:self-start [&>*]:pointer-events-auto"
        >
          <div className="flex h-[30px] items-center gap-[7px] rounded-full bg-studio-surface px-[11px] ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset">
            <span className="text-[11px] leading-[14px] font-medium whitespace-nowrap text-studio-ink">
              West Studio
            </span>
            <span className="h-2.5 w-px bg-studio-ink/20" />
            <span className="text-[11px] leading-[14px] whitespace-nowrap text-studio-muted">
              21 m²
            </span>
          </div>

          <div
            role="group"
            aria-label="Lighting"
            className="flex w-full max-w-[184px] gap-1.5 rounded-[18px] bg-studio-surface p-1 ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset"
          >
            <button
              type="button"
              onClick={() => setTheme('day')}
              aria-pressed={theme === 'day'}
              className={`flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-2xl text-[13px] transition-colors ${
                theme === 'day'
                  ? 'bg-studio-accent font-semibold text-studio-accent-ink'
                  : 'text-studio-muted hover:bg-studio-ink/5'
              }`}
            >
              <SunIcon className="size-[17px]" />
              Day
            </button>
            <button
              type="button"
              onClick={() => setTheme('night')}
              aria-pressed={theme === 'night'}
              className={`flex h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[14px] text-[13px] transition-colors ${
                theme === 'night'
                  ? 'bg-studio-accent font-semibold text-studio-accent-ink'
                  : 'text-studio-muted hover:bg-studio-ink/5'
              }`}
            >
              <MoonIcon className="size-[17px]" />
              Night
            </button>
          </div>
        </div>

        <CatalogRail railRef={catalogRef}>
          <StudioCatalog
            setup={setup}
            hasDesk={!!supportingDesk}
            open={openCategory}
            liftedId={liftedId}
            onToggle={(category) => {
              if (!dragRef.current)
                setOpenCategory((current) => (current === category ? null : category));
            }}
            onSelect={selectProduct}
            onGrab={(event, product) => {
              if ('category' in product) beginFurnitureDrag(event, product, 'catalog');
              else beginDrag(event, product, 'catalog');
            }}
          />
        </CatalogRail>
        <StudioCartPreview />
      </main>

      {photo && (
        <FloatingCatalogPhoto
          preview={photo}
          scalePhase={leaving && (leaving.kind === 'photo' ? 'out' : 'in')}
        />
      )}

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="studio-toast-in fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-studio-border bg-studio-bar px-4 py-2 text-xs font-medium whitespace-nowrap text-studio-ink shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
