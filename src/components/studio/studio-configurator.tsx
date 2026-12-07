'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { ChevronDownIcon, DeskIcon, MoreVerticalIcon, MoonIcon, SunIcon } from '@/components/icons';
import {
  availableDesk,
  availableDeskCutouts,
  desks,
  type AvailableDesk,
  type Desk,
} from './desk-catalog';
import { createRoomFloor, createWallPlacement, type Point, type RoomSize } from './desk-placement';
import {
  facesAway,
  furnitureCatalog,
  furnitureSurface,
  type FurnitureCategory,
  type FurnitureItem,
  type FurniturePose,
  type SupportingDesk,
} from './furniture-placement';
import {
  deskViewFrame,
  deskViewImage,
  deskViewSurface,
  frontDeskGeometry,
} from './desk-view-placement';
import { FurnitureCatalog, PlacedFurniture } from './room-furniture';
import { StudioCartPreview } from './studio-cart-preview';
import { PlacedDeskPiece, StudioBackdrop } from './studio-scene';
import { emptySetup, formatRent, removeSetupItem } from './studio-setup';
import { useStudioSetup } from './studio-setup-provider';

type DragSubject =
  | { kind: 'desk'; desk: AvailableDesk; grabX?: number }
  | { kind: 'furniture'; item: FurnitureItem; offset: Point };
type DragSession = DragSubject & {
  source: 'catalog' | 'placed';
  pointerId: number;
  target: HTMLElement;
  start: Point;
  moved: boolean;
};
type DragVisual = (
  | { kind: 'desk'; desk: AvailableDesk; t: number }
  | { kind: 'furniture'; item: FurnitureItem; pose: FurniturePose }
) & {
  source: DragSession['source'];
  valid: boolean;
};

export default function StudioConfigurator() {
  const {
    setup: { desk: placed, furniture },
    setSetup,
    hydrated,
    theme,
    setTheme,
    view,
    setView,
  } = useStudioSetup();
  const [openCategory, setOpenCategory] = useState<'desk' | FurnitureCategory | null>(null);
  const [drag, setDrag] = useState<DragVisual | null>(null);
  const [viewport, setViewport] = useState<{
    room: RoomSize;
    stage: RoomSize & { left: number; top: number };
    wide: boolean;
  } | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | null>(null);
  const roomRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const catalogRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragSession | null>(null);
  const suppressClickRef = useRef(false);
  const tileRefs = useRef<Partial<Record<Desk['id'], HTMLButtonElement | null>>>({});

  const deskView = view === 'desk';
  const dimmed = deskView && theme === 'night';
  const wide = viewport?.wide ?? true;
  const roomSize = viewport?.room;
  const frame = deskView && viewport ? deskViewFrame(viewport.stage) : null;
  const placedDesk = placed && availableDesk(placed.id);
  const placedWall =
    placedDesk && roomSize && createWallPlacement(placedDesk.art, roomSize, theme, wide);
  const placedGeometry = placed && placedWall?.geometry(placed.t);
  const floor = roomSize && createRoomFloor(roomSize, theme, wide, availableDeskCutouts);
  const supportingDesk =
    placedDesk && placedGeometry ? { art: placedDesk.art, geometry: placedGeometry } : null;
  const deskDrag = drag?.kind === 'desk' ? drag : null;
  const dragGeometry =
    deskDrag &&
    roomSize &&
    createWallPlacement(deskDrag.desk.art, roomSize, theme, wide)?.geometry(deskDrag.t);
  const visibleSupport =
    deskDrag?.valid && dragGeometry
      ? { art: deskDrag.desk.art, geometry: dragGeometry }
      : supportingDesk;
  function surfaceFor(item: FurnitureItem, support: SupportingDesk | null = supportingDesk) {
    if (!floor) return null;
    return frame
      ? deskViewSurface(item, floor, support, frame, furniture.chair)
      : furnitureSurface(item, floor, support);
  }
  const visibleFurniture = furnitureCatalog
    .flatMap((item) => {
      const selected = furniture[item.category];
      if (selected?.id !== item.id) return [];
      const pose = surfaceFor(item, visibleSupport)?.at(selected);
      return pose ? [{ item, pose }] : [];
    })
    .sort((a, b) => a.pose.contact.y - b.pose.contact.y);
  const deskCenterX = visibleSupport
    ? (frame?.center ?? visibleSupport.geometry.left + visibleSupport.geometry.width / 2)
    : undefined;
  const monitorContactX =
    drag?.kind === 'furniture' &&
    drag.item.category === 'monitor' &&
    (drag.valid || drag.source === 'placed')
      ? drag.pose.contact.x
      : visibleFurniture.find((entry) => entry.item.category === 'monitor')?.pose.contact.x;
  const deskOpen = openCategory === 'desk';
  const deskSubtitle = placedDesk
    ? placedDesk.name
    : deskOpen
      ? '4 of 6 desks available'
      : 'Solid oak, sits or stands';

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

  useEffect(() => {
    const element = roomRef.current;
    const controls = controlsRef.current;
    const catalog = catalogRef.current;
    if (!element || !controls || !catalog) return;
    const query = window.matchMedia('(min-width: 1024px)');
    const update = () => {
      const room = element.getBoundingClientRect();
      const bar = controls.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(element.parentElement!).columnGap) || 0;
      // The space below the lighting switch is free even on desktop. Use it
      // for the close-up, stopping before the catalog and its gutter.
      const left = query.matches ? bar.left - room.left : 0;
      const right = query.matches
        ? catalog.getBoundingClientRect().left - room.left - gap
        : room.width;
      const top = bar.bottom - room.top + 8;
      setViewport({
        room: { width: room.width, height: room.height },
        wide: query.matches,
        stage: {
          left,
          top,
          width: Math.max(0, right - left),
          height: Math.max(0, room.height - top),
        },
      });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    observer.observe(controls);
    observer.observe(catalog);
    query.addEventListener('change', update);
    return () => {
      observer.disconnect();
      query.removeEventListener('change', update);
    };
  }, []);

  const computePlacement = useEffectEvent(
    (event: PointerEvent, session: DragSession): DragVisual | null => {
      const room = roomRef.current;
      if (!room) return null;
      const rect = room.getBoundingClientRect();
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      let overRoom = true;
      if (session.source === 'catalog') {
        const hit = document.elementFromPoint(event.clientX, event.clientY);
        overRoom = room.contains(hit) && !hit?.closest('[data-room-control]');
      }
      const { source } = session;
      if (session.kind === 'desk') {
        const wall = createWallPlacement(session.desk.art, rect, theme, wide);
        if (!wall) return null;
        if (frame) {
          const stage = frame.stage;
          return {
            kind: 'desk',
            desk: session.desk,
            source,
            t: wall.geometry(placedGeometry?.t ?? 0.5).t,
            valid:
              overRoom &&
              point.x >= stage.left &&
              point.x <= stage.left + stage.width &&
              point.y >= stage.top &&
              point.y <= frame.bottom,
          };
        }
        return {
          kind: 'desk',
          desk: session.desk,
          source,
          t: wall.positionAtX(point.x, session.grabX),
          valid: source === 'placed' || (overRoom && wall.containsFloor(point)),
        };
      }
      const surface = surfaceFor(session.item);
      if (!surface) return null;
      const pose = surface.atContact({
        x: point.x - session.offset.x,
        y: point.y - session.offset.y,
      });
      return (
        pose && {
          kind: 'furniture',
          item: session.item,
          source,
          pose,
          valid: source === 'placed' || (overRoom && surface.accepts(point)),
        }
      );
    },
  );

  function placeFurniture(item: FurnitureItem, position: Point) {
    setSetup((current) => ({
      ...current,
      furniture: { ...current.furniture, [item.category]: { id: item.id, ...position } },
    }));
  }

  function placeDesk(desk: AvailableDesk, requestedT: number) {
    const geometry =
      roomSize && createWallPlacement(desk.art, roomSize, theme, wide)?.geometry(requestedT);
    if (!geometry) return;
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

  const commitDrop = useEffectEvent((drop: DragVisual) => {
    if (drop.kind === 'desk') placeDesk(drop.desk, drop.t);
    else placeFurniture(drop.item, drop.pose.position);
  });

  useEffect(() => {
    const finish = (session: DragSession) => {
      dragRef.current = null;
      setDrag(null);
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
      const placement = computePlacement(event, state);
      document.body.style.cursor = placement?.valid ? 'grabbing' : 'not-allowed';
      setDrag(placement);
    };

    const up = (event: PointerEvent) => {
      const state = dragRef.current;
      if (!state || state.pointerId !== event.pointerId) return;
      if (
        state.moved ||
        Math.hypot(event.clientX - state.start.x, event.clientY - state.start.y) >= 5
      ) {
        suppressClickRef.current = true;
        const drop = computePlacement(event, state);
        if (drop?.valid) commitDrop(drop);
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
    dragRef.current = {
      ...subject,
      source,
      pointerId: event.pointerId,
      target: event.currentTarget,
      start: { x: event.clientX, y: event.clientY },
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

  function handleTileClick(event: React.MouseEvent, desk: Desk) {
    if (!isTileClick(event) || !desk.available || placed?.id === desk.id) return;
    placeDesk(desk, placedGeometry?.t ?? 0.5);
  }

  function selectFurniture(event: React.MouseEvent, item: FurnitureItem) {
    if (!isTileClick(event) || !floor || furniture[item.category]?.id === item.id) return;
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
      const tile = tileRefs.current[id] ?? document.getElementById('desk-category');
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

  function resetSetup() {
    if (!hydrated || dragRef.current) return;
    setView('room');
    setOpenCategory(null);
    setSetup(emptySetup);
    setTheme('day');
    setMoreOpen(false);
    showToast('Setup reset');
  }

  return (
    <div
      data-theme={theme}
      className="studio-theme flex min-h-svh flex-col gap-3 bg-studio-page p-3 text-studio-ink transition-colors duration-500 sm:p-4 lg:h-svh lg:min-h-[calc(var(--studio-room-min-height)+108px)] lg:overflow-hidden lg:p-5"
    >
      <header className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[24px] bg-studio-bar py-2.5 pr-3 pl-4 transition-colors duration-500 md:h-14 md:flex-nowrap md:py-0 md:pr-4">
        <div className="flex min-w-0 flex-1 items-center gap-3 pl-1">
          <Link href="/" aria-label="monis Studio home" className="shrink-0">
            <Image
              src={theme === 'day' ? '/brand/monis-studio.svg' : '/brand/monis-studio-night.svg'}
              width={151}
              height={33}
              alt="monis Studio"
              loading="eager"
              className="h-[26px] w-auto sm:h-[28px] lg:h-[33px]"
            />
          </Link>
        </div>

        <div className="hidden shrink-0 items-center gap-1.5 md:flex">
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
            className={`h-10 rounded-[20px] px-[18px] text-[15px] transition-colors ${
              view === 'desk'
                ? 'bg-studio-choice font-semibold text-studio-choice-ink'
                : 'text-studio-soft hover:text-studio-ink'
            }`}
          >
            Desk View
          </button>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-end gap-2 pl-1">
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
                  <button
                    type="button"
                    onClick={() => {
                      setTheme(theme === 'day' ? 'night' : 'day');
                      setMoreOpen(false);
                    }}
                    className="w-full rounded-xl px-3 py-2 text-left text-sm text-studio-ink transition-colors hover:bg-studio-ink/5"
                  >
                    Switch to {theme === 'day' ? 'night' : 'day'}
                  </button>
                </div>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex w-full justify-center gap-1.5 pb-0.5 md:hidden">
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
            className={`h-[38px] rounded-2xl px-[18px] text-[15px] transition-colors ${
              view === 'desk'
                ? 'bg-studio-choice font-semibold text-studio-choice-ink'
                : 'text-studio-soft hover:text-studio-ink'
            }`}
          >
            Desk View
          </button>
        </div>
      </header>

      <main className="relative flex flex-1 flex-col overflow-hidden rounded-[24px] bg-studio-main transition-colors duration-500 lg:grid lg:min-h-0 lg:grid-cols-[184px_minmax(0,1fr)_288px] lg:items-stretch lg:gap-4 lg:p-4">
        <h1 className="sr-only">monis Studio workspace configurator</h1>
        <div
          ref={roomRef}
          data-studio-view={view}
          className="absolute inset-x-0 top-0 h-[44svh] min-h-(--studio-room-min-height) overflow-hidden lg:inset-0 lg:h-auto lg:min-h-0"
        >
          <StudioBackdrop deskView={deskView} theme={theme} wide={wide} />
          <span id="studio-desk-keys" className="sr-only">
            {deskView
              ? 'Use Room View to move the desk along the wall.'
              : 'Drag along the wall or use the left and right arrow keys.'}{' '}
            Press Delete to remove the desk.
          </span>
          {placedDesk && placedGeometry && (
            <PlacedDeskPiece
              name={placedDesk.name}
              image={deskView ? placedDesk.art.front.image : placedDesk.art.image}
              geometry={
                frame
                  ? frontDeskGeometry(placedDesk.art.front, frame, placedGeometry.t)
                  : placedGeometry
              }
              dimmed={dimmed}
              hidden={deskDrag?.source === 'placed' || (deskView && deskDrag?.valid)}
              onGrab={deskView ? undefined : (event) => beginDrag(event, placedDesk, 'placed')}
              onKeyDown={moveWithKeyboard}
              onRemove={removePlaced}
            />
          )}
          {deskDrag && dragGeometry && (
            <PlacedDeskPiece
              name={deskDrag.desk.name}
              image={deskView ? deskDrag.desk.art.front.image : deskDrag.desk.art.image}
              geometry={
                frame
                  ? frontDeskGeometry(deskDrag.desk.art.front, frame, dragGeometry.t)
                  : dragGeometry
              }
              dimmed={dimmed}
              preview={deskDrag.valid ? 'valid' : 'invalid'}
            />
          )}
          <span id="studio-furniture-keys" className="sr-only">
            Drag or use the arrow keys to move. Hold Shift for a larger step. Press Delete to
            remove.
            {deskView &&
              ' In Desk View the backrest moves left and right; change chair depth in Room View.'}
          </span>
          {visibleFurniture.map(({ item, pose }) => (
            <PlacedFurniture
              key={item.id}
              item={item}
              pose={pose}
              image={deskView ? deskViewImage(item) : undefined}
              dimmed={dimmed}
              flipped={facesAway(item.category, pose.contact.x, deskCenterX, monitorContactX)}
              hidden={
                drag?.kind === 'furniture' &&
                drag.item.category === item.category &&
                (drag.source === 'placed' || drag.valid)
              }
              onGrab={(event, piece) => beginFurnitureDrag(event, piece, 'placed')}
              onKeyDown={moveFurnitureWithKeyboard}
              onRemove={removeFurniture}
            />
          ))}
          {drag?.kind === 'furniture' && (
            <PlacedFurniture
              item={drag.item}
              pose={drag.pose}
              image={deskView ? deskViewImage(drag.item) : undefined}
              dimmed={dimmed}
              preview={drag.valid ? 'valid' : 'invalid'}
              flipped={facesAway(
                drag.item.category,
                drag.pose.contact.x,
                deskCenterX,
                monitorContactX,
              )}
            />
          )}
        </div>

        <div className="h-[44svh] min-h-(--studio-room-min-height) shrink-0 lg:hidden" />

        <div
          ref={controlsRef}
          className="pointer-events-none absolute top-4 right-4 left-4 z-20 flex flex-wrap items-center justify-between gap-2 lg:static lg:col-start-1 lg:flex lg:flex-col lg:items-start lg:justify-start lg:gap-2.5 lg:self-start [&>*]:pointer-events-auto"
        >
          <div className="flex h-[30px] items-center gap-[7px] rounded-full bg-studio-surface px-[11px] backdrop-blur-2xl transition-colors duration-500">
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

        <div
          ref={catalogRef}
          className="studio-scroll relative z-20 flex flex-col gap-2 p-3 lg:pointer-events-none lg:col-start-3 lg:min-h-0 lg:gap-2 lg:overflow-y-auto lg:p-0 lg:[&>*]:pointer-events-auto"
        >
          <section className="rounded-[18px] bg-studio-surface ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset">
            <button
              type="button"
              onClick={() => setOpenCategory((current) => (current === 'desk' ? null : 'desk'))}
              aria-expanded={deskOpen}
              id="desk-category"
              aria-controls="desk-options"
              className={`flex w-full items-center gap-3 p-2.5 text-left focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:outline-none ${
                deskOpen ? 'pb-2' : ''
              }`}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-[15px]">
                <DeskIcon className="size-6 text-[var(--studio-icon-desk)]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base leading-tight font-semibold text-studio-ink">
                  Desk
                </span>
                <span className="mt-0.5 block truncate text-[11px] leading-tight text-studio-muted">
                  {deskSubtitle}
                </span>
              </span>
              <ChevronDownIcon
                className={`size-[18px] shrink-0 text-studio-soft transition-transform duration-200 ${
                  deskOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {deskOpen ? (
              <div
                id="desk-options"
                className="studio-panel-in grid grid-cols-2 gap-2 px-2.5 pb-2.5"
              >
                {desks.map((desk) => {
                  const selected = placed?.id === desk.id;
                  return (
                    <button
                      key={desk.id}
                      ref={(element) => {
                        tileRefs.current[desk.id] = element;
                      }}
                      type="button"
                      onClick={(event) => handleTileClick(event, desk)}
                      onPointerDown={(event) => beginDrag(event, desk, 'catalog')}
                      disabled={!desk.available}
                      aria-pressed={desk.available ? selected : undefined}
                      className={`group flex flex-col rounded-[12px] text-left focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:outline-none ${
                        desk.available
                          ? 'cursor-grab touch-none select-none active:cursor-grabbing'
                          : 'cursor-not-allowed'
                      }`}
                    >
                      <span
                        className={`relative block h-16 w-full overflow-hidden rounded-[12px] bg-white transition-shadow duration-200 ${
                          selected
                            ? 'ring-2 ring-studio-accent'
                            : desk.available
                              ? 'group-hover:shadow-[0_4px_14px_rgba(17,17,17,0.12)] group-hover:ring-1 group-hover:ring-studio-ink/15'
                              : ''
                        }`}
                      >
                        <Image
                          src={desk.image}
                          alt=""
                          fill
                          draggable={false}
                          sizes="(max-width: 1023px) 50vw, 130px"
                          className={`transition-transform duration-300 ${
                            desk.available ? 'object-contain' : 'object-cover opacity-[0.45]'
                          } ${desk.available ? 'group-hover:scale-[1.02]' : ''}`}
                        />
                      </span>

                      <span className="mt-[5px] flex h-7 flex-col">
                        <span
                          className={`text-[12.5px] leading-[15px] font-semibold ${
                            desk.available ? 'text-studio-ink' : 'text-[#A6A6A6]'
                          }`}
                        >
                          {desk.name}
                        </span>
                        <span
                          className={`text-[9.5px] leading-[13px] whitespace-nowrap ${
                            desk.available ? 'text-studio-muted' : 'text-[#B0B0B0]'
                          }`}
                        >
                          {desk.spec}
                        </span>
                      </span>

                      <span className="mt-[5px] flex h-[15px] items-end gap-1">
                        {!desk.available && (
                          <span className="text-[9px] leading-[11px] text-[#A45B40]">
                            Out of stock
                          </span>
                        )}
                        <span
                          className={`text-[12.5px] leading-[15px] ${
                            desk.available
                              ? 'font-semibold text-studio-ink'
                              : 'font-medium text-[#BFBFBF]'
                          }`}
                        >
                          {formatRent(desk.weeklyCents)}/wk
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>

          <FurnitureCatalog
            deskView={deskView}
            hasDesk={!!supportingDesk}
            selection={furniture}
            open={openCategory}
            onToggle={(category) =>
              setOpenCategory((current) => (current === category ? null : category))
            }
            onSelect={selectFurniture}
            onGrab={(event, item) => beginFurnitureDrag(event, item, 'catalog')}
          />

          <StudioCartPreview />
        </div>
      </main>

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
