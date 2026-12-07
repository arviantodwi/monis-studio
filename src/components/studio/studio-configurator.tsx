'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  ChevronDownIcon,
  CloseIcon,
  DeskIcon,
  GripIcon,
  MoonIcon,
  ShareIcon,
  ShoppingBagIcon,
  SunIcon,
} from '@/components/icons';
import {
  clamp,
  createRoomFloor,
  createWallPlacement,
  deskCutouts,
  legacyWallPosition,
  type DeskCutout,
  type Point,
  type RoomSize,
  type Theme,
} from './desk-placement';
import {
  furnitureCatalog,
  furnitureSurface,
  restoreFurniture,
  type FurnitureCategory,
  type FurnitureItem,
  type FurniturePose,
  type FurnitureSelection,
} from './furniture-placement';
import { FurnitureCatalog, RoomFurniture } from './room-furniture';

type View = 'room' | 'desk';
type DeskId = 'oak-sit-stand' | 'chalk-sit-stand' | 'walnut-corner' | 'slate-fixed';

type DeskInfo = {
  id: DeskId;
  name: string;
  spec: string;
  priceLabel: string;
  price: string;
  image: string;
};
type AvailableDesk = DeskInfo & { available: true; art: DeskCutout; weekly: string };
type Desk = AvailableDesk | (DeskInfo & { available: false });

type PlacedDesk = { id: DeskId; t: number };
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

const desks: Desk[] = [
  {
    id: 'oak-sit-stand',
    name: 'Oak Sit-Stand',
    spec: `Electric · ${deskCutouts.oak.catalogWidthsCm.join('–')} cm`,
    priceLabel: 'from',
    price: '$34/wk',
    weekly: '34',
    image: '/studio/desks/sit-stand-oak.png',
    art: deskCutouts.oak,
    available: true,
  },
  {
    id: 'chalk-sit-stand',
    name: 'Chalk Sit-Stand',
    spec: `Electric · ${deskCutouts.chalk.catalogWidthsCm.join('–')} cm`,
    priceLabel: 'from',
    price: '$19/wk',
    weekly: '19',
    image: '/studio/desks/sit-stand-birch.png',
    art: deskCutouts.chalk,
    available: true,
  },
  {
    id: 'walnut-corner',
    name: 'Walnut Corner',
    spec: 'Electric · 160 cm',
    priceLabel: 'Out of stock',
    price: '$46/wk',
    image: '/studio/desks/walnut-corner.png',
    available: false,
  },
  {
    id: 'slate-fixed',
    name: 'Slate Fixed',
    spec: 'Fixed height · 160 cm',
    priceLabel: 'Out of stock',
    price: '$22/wk',
    image: '/studio/desks/slate-fixed.png',
    available: false,
  },
];

const availableDeskCutouts = desks.flatMap((desk) => (desk.available ? [desk.art] : []));
const STORAGE_KEY = 'monis-studio-placed-desk';

function availableDesk(id: unknown) {
  return desks.find((desk): desk is AvailableDesk => desk.available && desk.id === id);
}

export default function StudioConfigurator() {
  const [theme, setTheme] = useState<Theme>('day');
  const [view, setView] = useState<View>('room');
  const [openCategory, setOpenCategory] = useState<'desk' | FurnitureCategory | null>(null);
  const [placed, setPlaced] = useState<PlacedDesk | null>(null);
  const [furniture, setFurniture] = useState<FurnitureSelection>({});
  const [hydrated, setHydrated] = useState(false);
  const [drag, setDrag] = useState<DragVisual | null>(null);
  const [roomSize, setRoomSize] = useState<RoomSize | null>(null);
  const [wide, setWide] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | null>(null);
  const roomRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragSession | null>(null);
  const suppressClickRef = useRef(false);
  const tileRefs = useRef<Partial<Record<DeskId, HTMLButtonElement | null>>>({});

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
  const roomFurniture = furnitureCatalog
    .flatMap((item) => {
      const selected = furniture[item.category];
      if (view !== 'room' || selected?.id !== item.id || !floor) return [];
      const pose = furnitureSurface(item, floor, visibleSupport)?.at(selected);
      return pose ? [{ item, pose }] : [];
    })
    .sort((a, b) => a.pose.contact.y - b.pose.contact.y);
  const deskCenterX = visibleSupport
    ? visibleSupport.geometry.left + visibleSupport.geometry.width / 2
    : undefined;
  const monitorContactX = roomFurniture.find((entry) => entry.item.category === 'monitor')?.pose
    .contact.x;
  // The artwork faces right for chairs and left for the lamp, so mirror a piece
  // that stands on the far side of its reference: chairs turn toward the desk's
  // midpoint, the lamp turns toward the monitor.
  const facesAway = (category: FurnitureCategory, contactX: number) =>
    category === 'lamp'
      ? monitorContactX !== undefined && contactX < monitorContactX
      : category === 'chair'
        ? deskCenterX !== undefined && contactX > deskCenterX
        : false;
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
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          id?: DeskId;
          t?: number;
          x?: number;
          furniture?: unknown;
        };
        const desk = availableDesk(parsed.id);
        const t =
          typeof parsed.t === 'number' && Number.isFinite(parsed.t)
            ? parsed.t
            : typeof parsed.x === 'number' && Number.isFinite(parsed.x)
              ? legacyWallPosition(parsed.x)
              : null;
        if (desk && t !== null) {
          setPlaced({ id: desk.id, t: clamp(t, 0, 1) });
        }
        setFurniture(restoreFurniture(parsed.furniture, !!desk && t !== null));
      }
    } catch {
      // Ignore unreadable or malformed stored state.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const hasFurniture = Object.keys(furniture).length > 0;
      if (placed || hasFurniture) {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(hasFurniture ? { ...placed, furniture } : placed),
        );
      } else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage can be unavailable; placement still works for the session.
    }
  }, [placed, furniture, hydrated]);

  useEffect(() => {
    const element = roomRef.current;
    if (!element) return;
    const update = () => {
      const { width, height } = element.getBoundingClientRect();
      setRoomSize({ width, height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    const query = window.matchMedia('(min-width: 1024px)');
    const onQuery = () => setWide(query.matches);
    onQuery();
    query.addEventListener('change', onQuery);
    return () => {
      observer.disconnect();
      query.removeEventListener('change', onQuery);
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
        return {
          kind: 'desk',
          desk: session.desk,
          source,
          t: wall.positionAtX(point.x, session.grabX),
          valid: source === 'placed' || (overRoom && wall.containsFloor(point)),
        };
      }
      const surface = floor && furnitureSurface(session.item, floor, supportingDesk);
      if (!surface || view !== 'room') return null;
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
    setFurniture((current) => ({ ...current, [item.category]: { id: item.id, ...position } }));
  }

  function placeDesk(desk: AvailableDesk, requestedT: number) {
    const geometry =
      roomSize && createWallPlacement(desk.art, roomSize, theme, wide)?.geometry(requestedT);
    if (!geometry) return;
    setPlaced({ id: desk.id, t: geometry.t });
    // If this move displaced the chair, keep the spot shown in the preview
    // even when the desk is moved away or removed later.
    const seat = furniture.chair;
    const chair = seat && furnitureCatalog.find((item) => item.id === seat.id);
    if (chair && seat && floor) {
      const pose = furnitureSurface(chair, floor, { art: desk.art, geometry })?.at(seat);
      if (pose) placeFurniture(chair, pose.position);
    }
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
    if (dragRef.current || !event.isPrimary || event.button !== 0) return;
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
    if (view !== 'room' || (item.category !== 'chair' && !supportingDesk)) return;
    let offset = { x: 0, y: 0 };
    if (source === 'placed') {
      const room = roomRef.current?.getBoundingClientRect();
      const piece = roomFurniture.find((entry) => entry.item.id === item.id);
      if (!room || !piece) return;
      offset = {
        x: event.clientX - room.left - piece.pose.contact.x,
        y: event.clientY - room.top - piece.pose.contact.y,
      };
    }
    startDrag(event, { kind: 'furniture', item, offset }, source);
  }

  function isTileClick(event: React.MouseEvent) {
    if (dragRef.current) return false;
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
    if (
      !isTileClick(event) ||
      !floor ||
      view !== 'room' ||
      furniture[item.category]?.id === item.id
    )
      return;
    const surface = furnitureSurface(item, floor, supportingDesk);
    const previous = roomFurniture.find((entry) => entry.item.category === item.category);
    const pose = surface?.at(previous?.pose.position ?? surface.defaultPosition);
    if (pose) placeFurniture(item, pose.position);
  }

  function removeFurniture(item: FurnitureItem) {
    if (dragRef.current) return;
    setFurniture((current) => {
      const next = { ...current };
      delete next[item.category];
      return next;
    });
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
    const surface = furnitureSurface(item, floor, supportingDesk);
    if (!surface) return;
    const step = event.shiftKey ? 0.1 : 0.025;
    const position = { ...pose.position };
    switch (event.key) {
      case 'ArrowLeft':
        position.x -= step;
        break;
      case 'ArrowRight':
        position.x += step;
        break;
      case 'ArrowUp':
        position.y -= step;
        break;
      case 'ArrowDown':
        position.y += step;
        break;
      default:
        return;
    }
    event.preventDefault();
    const next = surface.at(position);
    if (next) placeFurniture(item, next.position);
  }

  function removePlaced() {
    if (dragRef.current) return;
    const id = placed?.id;
    setPlaced(null);
    const seat = roomFurniture.find((entry) => entry.item.category === 'chair');
    setFurniture((current) =>
      current.chair ? { chair: { ...current.chair, ...seat?.pose.position } } : {},
    );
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
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const step = event.shiftKey ? 0.06 : 0.02;
    const offset = event.key === 'ArrowRight' ? step : -step;
    placeDesk(placedDesk, placedGeometry.t + offset);
  }

  function chooseView(nextView: View) {
    if (dragRef.current) return;
    setView(nextView);
    if (nextView === 'desk') setOpenCategory('desk');
  }

  function resetSetup() {
    if (dragRef.current) return;
    setView('room');
    setOpenCategory(null);
    setPlaced(null);
    setFurniture({});
    setTheme('day');
    setMoreOpen(false);
    showToast('Setup reset');
  }

  async function shareSetup() {
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title: 'monis Studio setup', text: 'West Studio · 21 m²', url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      showToast('Setup link copied');
      return;
    } catch {
      const field = document.createElement('textarea');
      field.value = url;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      let copied = false;
      try {
        copied = document.execCommand('copy');
      } finally {
        document.body.removeChild(field);
      }
      showToast(copied ? 'Setup link copied' : 'Share this page from your browser');
    }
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
          <button
            type="button"
            onClick={shareSetup}
            aria-label="Share setup"
            className="flex h-[38px] items-center gap-2.5 rounded-2xl bg-studio-accent px-[14px] text-studio-accent-ink transition-transform hover:-translate-y-px focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:outline-none sm:px-[18px]"
          >
            <ShareIcon className="size-5" />
            <span className="hidden text-base font-bold sm:inline">Share setup</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((open) => !open)}
              aria-expanded={moreOpen}
              aria-controls="studio-options"
              aria-label="More options"
              className="flex h-[38px] w-10 items-center justify-center rounded-2xl bg-studio-control text-studio-control-ink transition-colors hover:bg-studio-ink/10 focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <GripIcon className="size-5" />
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
          className="absolute inset-x-0 top-0 h-[44svh] min-h-(--studio-room-min-height) overflow-hidden lg:inset-0 lg:h-auto lg:min-h-0"
        >
          <div className="absolute inset-0" aria-hidden="true">
            <Image
              src="/studio/image-1.png"
              alt=""
              fill
              loading="eager"
              sizes="(max-width: 1204px) 100vw, 1204px"
              className={`object-cover transition-opacity duration-700 ${
                theme === 'day' ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ objectPosition: wide ? '50% 100%' : '36% 100%' }}
            />
            <Image
              src="/studio/image-2.png"
              alt=""
              fill
              loading="eager"
              sizes="(max-width: 1204px) 100vw, 1204px"
              className={`object-cover transition-opacity duration-700 ${
                theme === 'night' ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ objectPosition: wide ? '50% 100%' : '36% 100%' }}
            />
            <div hidden className="studio-shade absolute inset-x-0 bottom-0" />
          </div>
          <span id="studio-desk-keys" className="sr-only">
            Drag along the wall or use the left and right arrow keys. Press Delete to remove the
            desk.
          </span>
          {placedDesk && placedGeometry && (
            <div
              className={`group absolute z-10 ${deskDrag?.source === 'placed' ? 'pointer-events-none opacity-0' : ''}`}
              style={{
                left: placedGeometry.left,
                top: placedGeometry.top,
                width: placedGeometry.width,
                height: placedGeometry.height,
              }}
            >
              <div
                role="group"
                tabIndex={0}
                aria-label={`Move ${placedDesk.name}`}
                aria-describedby="studio-desk-keys"
                className="absolute inset-0 origin-top-left cursor-grab touch-none select-none focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:outline-none active:cursor-grabbing"
                style={{ transform: `matrix(1, ${placedGeometry.shear}, 0, 1, 0, 0)` }}
                onPointerDown={(event) => beginDrag(event, placedDesk, 'placed')}
                onKeyDown={moveWithKeyboard}
              >
                <Image
                  src={placedDesk.art.image}
                  alt=""
                  fill
                  sizes="520px"
                  draggable={false}
                  className="pointer-events-none object-contain drop-shadow-[0_2px_3px_rgba(45,28,12,0.20)]"
                />
              </div>
              <button
                type="button"
                data-room-control=""
                onClick={removePlaced}
                aria-label={`Remove ${placedDesk.name}`}
                style={{ left: Math.max(4, 4 - placedGeometry.left) }}
                className="absolute top-1 z-10 flex size-7 items-center justify-center rounded-full bg-white/95 text-[#111111] opacity-0 shadow-md ring-1 ring-black/10 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:outline-none [@media(pointer:coarse)]:opacity-100"
              >
                <CloseIcon className="size-4" />
              </button>
            </div>
          )}
          {deskDrag && dragGeometry && (
            <div
              aria-hidden
              className="pointer-events-none absolute z-10 origin-top-left"
              style={{
                left: dragGeometry.left,
                top: dragGeometry.top,
                width: dragGeometry.width,
                height: dragGeometry.height,
                transform: `matrix(1, ${dragGeometry.shear}, 0, 1, 0, 0)`,
                opacity: deskDrag.valid ? 0.92 : 0.4,
              }}
            >
              <Image
                src={deskDrag.desk.art.image}
                alt=""
                fill
                sizes="520px"
                draggable={false}
                className="object-contain"
              />
            </div>
          )}
          <span id="studio-furniture-keys" className="sr-only">
            Drag or use the arrow keys to move. Hold Shift for a larger step. Press Delete to
            remove.
          </span>
          {roomFurniture.map(({ item, pose }) => (
            <RoomFurniture
              key={item.id}
              item={item}
              pose={pose}
              flipped={facesAway(item.category, pose.contact.x)}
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
            <RoomFurniture
              item={drag.item}
              pose={drag.pose}
              preview={drag.valid ? 'valid' : 'invalid'}
              flipped={facesAway(drag.item.category, drag.pose.contact.x)}
            />
          )}
        </div>

        <div className="h-[44svh] min-h-(--studio-room-min-height) shrink-0 lg:hidden" />

        <div className="pointer-events-none absolute top-4 right-4 left-4 z-20 flex flex-wrap items-center justify-between gap-2 lg:static lg:col-start-1 lg:flex lg:flex-col lg:items-start lg:justify-start lg:gap-2.5 [&>*]:pointer-events-auto">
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

        <div className="studio-scroll relative z-20 flex flex-col gap-2 p-3 lg:pointer-events-none lg:col-start-3 lg:min-h-0 lg:gap-2 lg:overflow-y-auto lg:p-0 lg:[&>*]:pointer-events-auto">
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
                        <span
                          className={`text-[9px] leading-[11px] ${
                            desk.available ? 'text-studio-muted' : 'text-[#A45B40]'
                          }`}
                        >
                          {desk.priceLabel}
                        </span>
                        <span
                          className={`text-[12.5px] leading-[15px] ${
                            desk.available
                              ? 'font-semibold text-studio-ink'
                              : 'font-medium text-[#BFBFBF]'
                          }`}
                        >
                          {desk.price}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>

          <FurnitureCatalog
            roomView={view === 'room'}
            hasDesk={!!supportingDesk}
            selection={furniture}
            open={openCategory}
            onToggle={(category) =>
              setOpenCategory((current) => (current === category ? null : category))
            }
            onSelect={selectFurniture}
            onGrab={(event, item) => beginFurnitureDrag(event, item, 'catalog')}
            onRemove={removeFurniture}
          />

          <section className="mt-2 rounded-[18px] bg-studio-surface px-3 py-[11px] ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset lg:mt-auto">
            <div className="flex items-end justify-between gap-2">
              <div className="flex flex-col gap-px">
                <span className="text-[10px] text-studio-muted">
                  {Object.keys(furniture).length ? 'Desk rental' : 'Setup total'}
                </span>
                <span className="flex items-baseline gap-0.5">
                  <span className="text-[22px] leading-none font-bold text-studio-ink">
                    {placedDesk ? `US$${placedDesk.weekly}` : 'US$0'}
                  </span>
                  {placedDesk ? (
                    <span className="text-[13px] leading-none font-semibold text-studio-muted">
                      /wk
                    </span>
                  ) : null}
                </span>
                <span className="mt-0.5 text-[10px] text-studio-muted">incl. VAT</span>
              </div>
              <div className="w-[160px] shrink-0">
                <button
                  type="button"
                  onClick={() => showToast('Your setup is ready to check out')}
                  className="flex h-[38px] w-full items-center justify-center gap-2 rounded-2xl bg-studio-primary text-[13px] font-semibold text-studio-primary-ink transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <ShoppingBagIcon className="size-4" />
                  Checkout setup
                </button>
              </div>
            </div>
          </section>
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
