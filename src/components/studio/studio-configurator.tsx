'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArmchairIcon,
  ChevronDownIcon,
  CloseIcon,
  DeskIcon,
  GripIcon,
  LampDeskIcon,
  MonitorIcon,
  MoonIcon,
  ShareIcon,
  ShoppingBagIcon,
  SunIcon,
} from '@/components/icons';

type Theme = 'day' | 'night';
type View = 'room' | 'desk';
type DeskId = 'oak-sit-stand' | 'chalk-sit-stand' | 'walnut-corner' | 'slate-fixed';

type Desk = {
  id: DeskId;
  name: string;
  spec: string;
  priceLabel: string;
  price: string;
  weekly?: string;
  image: string;
  placedImage?: string;
  placedAspect?: number;
  anchorX?: number;
  anchorY?: number;
  available: boolean;
};

type PlacedDesk = { id: DeskId; t: number };
type Placement = {
  t: number;
  px: number;
  py: number;
  width: number;
  height: number;
  valid: boolean;
};
type DragVisual = {
  id: DeskId;
  source: 'catalog' | 'placed';
  t: number;
  valid: boolean;
  ghostX: number;
  ghostY: number;
  width: number;
  height: number;
};

const desks: Desk[] = [
  {
    id: 'oak-sit-stand',
    name: 'Oak Sit-Stand',
    spec: 'Electric · 120–160 cm',
    priceLabel: 'from',
    price: '$34/wk',
    weekly: '34',
    image: '/studio/desks/sit-stand-oak.png',
    placedImage: '/studio/desks/placed-oak.png',
    placedAspect: 798 / 497,
    anchorX: 0.665,
    anchorY: 0.82,
    available: true,
  },
  {
    id: 'chalk-sit-stand',
    name: 'Chalk Sit-Stand',
    spec: 'Electric · 140 cm',
    priceLabel: 'from',
    price: '$19/wk',
    weekly: '19',
    image: '/studio/desks/sit-stand-birch.png',
    placedImage: '/studio/desks/placed-chalk.png',
    placedAspect: 944 / 543,
    anchorX: 0.64,
    anchorY: 0.815,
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

const ROOM_W = 1352;
const ROOM_H = 760;
const RAIL_WIDTH = 288;
const STORAGE_KEY = 'monis-studio-placed-desk';

// Red wall axes traced from the Pencil source (VYVM1 day, l4otb night), as
// room-image fractions. The desk's back-foot midpoint sits on this segment and
// its front feet extend forward onto the yellow floor below.
const FLOOR = {
  day: { ax0: 0.3665, ay0: 0.7599, ax1: 0.7973, ay1: 0.877 },
  night: { ax0: 0.3691, ay0: 0.7625, ax1: 0.8033, ay1: 0.8809 },
  deskWidth: 0.32,
  scaleBase: 0.88,
  scaleGrow: 0.18,
  minT: 0.03,
  maxT: 0.97,
  edgeGap: 8,
};

type FloorGuide = (typeof FLOOR)['day'];

function floorGuide(theme: Theme): FloorGuide {
  return theme === 'night' ? FLOOR.night : FLOOR.day;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

type RoomLayout = {
  scale: number;
  offX: number;
  imgHpx: number;
  toMainX: (ix: number) => number;
  toMainY: (iy: number) => number;
  imageX: (mx: number) => number;
};

function roomLayout(width: number, height: number, wide: boolean): RoomLayout {
  const scale = Math.max(width / ROOM_W, height / ROOM_H);
  const offX = (width - ROOM_W * scale) * (wide ? 0.5 : 0.36);
  const offY = (height - ROOM_H * scale) * 0.5;
  return {
    scale,
    offX,
    imgHpx: ROOM_H * scale,
    toMainX: (ix) => offX + ix * ROOM_W * scale,
    toMainY: (iy) => offY + iy * ROOM_H * scale,
    imageX: (mx) => (mx - offX) / (ROOM_W * scale),
  };
}

function lineEnds(rect: { width: number; height: number }, wide: boolean, guide: FloorGuide) {
  const layout = roomLayout(rect.width, rect.height, wide);
  return {
    a: { x: layout.toMainX(guide.ax0), y: layout.toMainY(guide.ay0) },
    b: { x: layout.toMainX(guide.ax1), y: layout.toMainY(guide.ay1) },
  };
}

function deskScale(t: number) {
  return FLOOR.scaleBase + FLOOR.scaleGrow * t;
}

export default function StudioConfigurator() {
  const [theme, setTheme] = useState<Theme>('day');
  const [view, setView] = useState<View>('room');
  const [deskOpen, setDeskOpen] = useState(false);
  const [placed, setPlaced] = useState<PlacedDesk | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [drag, setDrag] = useState<DragVisual | null>(null);
  const [roomSize, setRoomSize] = useState<{ w: number; h: number } | null>(null);
  const [wide, setWide] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | null>(null);
  const roomRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    id: DeskId;
    source: 'catalog' | 'placed';
    startX: number;
    startY: number;
    offsetX: number;
    moved: boolean;
  } | null>(null);
  const lastPlacementRef = useRef<Placement | null>(null);
  const suppressClickRef = useRef(false);
  const tileRefs = useRef<Partial<Record<DeskId, HTMLButtonElement | null>>>({});

  const placedDesk = placed ? (desks.find((desk) => desk.id === placed.id) ?? null) : null;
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
        const parsed = JSON.parse(raw) as { id?: DeskId; t?: number; x?: number };
        const guide = floorGuide('day');
        const t =
          typeof parsed.t === 'number'
            ? parsed.t
            : typeof parsed.x === 'number'
              ? (parsed.x - guide.ax0) / (guide.ax1 - guide.ax0)
              : null;
        if (parsed.id && desks.some((desk) => desk.id === parsed.id) && t !== null) {
          setPlaced({ id: parsed.id, t: clamp(t, 0, 1) });
        }
      }
    } catch {
      // Ignore unreadable or malformed stored state.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (placed) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(placed));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage can be unavailable; placement still works for the session.
    }
  }, [placed, hydrated]);

  useEffect(() => {
    const element = roomRef.current;
    if (!element) return;
    const update = () => setRoomSize({ w: element.clientWidth, h: element.clientHeight });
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

  function clampDeskT(
    desk: Desk,
    t: number,
    rect: { width: number; height: number },
    guide: FloorGuide,
  ) {
    const { a, b } = lineEnds(rect, wide, guide);
    const anchor = desk.anchorX ?? 0.5;
    const railLeftPx = wide ? rect.width - RAIL_WIDTH : rect.width;
    const railLimit = Math.min(rect.width, railLeftPx + 0.05 * rect.width);
    let value = clamp(t, FLOOR.minT, FLOOR.maxT);
    for (let pass = 0; pass < 2; pass++) {
      const width = FLOOR.deskWidth * rect.width * deskScale(value);
      const leftLimit = a.x + anchor * width + FLOOR.edgeGap;
      const rightLimit = railLimit - (1 - anchor) * width - FLOOR.edgeGap;
      if (rightLimit <= leftLimit) return clamp(0.5, FLOOR.minT, FLOOR.maxT);
      const tMin = (leftLimit - a.x) / (b.x - a.x);
      const tMax = (rightLimit - a.x) / (b.x - a.x);
      value = clamp(value, tMin, tMax);
    }
    return clamp(value, FLOOR.minT, FLOOR.maxT);
  }

  function placedGeometry(desk: Desk, t: number) {
    const rect = roomRef.current?.getBoundingClientRect();
    if (!rect || !desk.placedAspect) return null;
    const guide = floorGuide(theme);
    const { a, b } = lineEnds(rect, wide, guide);
    const placedT = clampDeskT(desk, t, rect, guide);
    const px = a.x + (b.x - a.x) * placedT;
    const py = a.y + (b.y - a.y) * placedT;
    const width = FLOOR.deskWidth * rect.width * deskScale(placedT);
    const height = width / desk.placedAspect;
    const left = px - (desk.anchorX ?? 0.5) * width;
    const top = py - (desk.anchorY ?? 0.5) * height;
    return { rect, left, top, width, height, px, py, t: placedT };
  }

  const computePlacement = useCallback(
    (clientX: number, clientY: number, desk: Desk): Placement | null => {
      const rect = roomRef.current?.getBoundingClientRect();
      if (!rect || rect.width < 40) return null;
      const guide = floorGuide(theme);
      const { a, b } = lineEnds(rect, wide, guide);
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq <= 0) return null;
      const rawT = ((mx - a.x) * dx + (my - a.y) * dy) / lenSq;
      const t = clampDeskT(desk, rawT, rect, guide);
      const px = a.x + dx * t;
      const py = a.y + dy * t;
      const width = FLOOR.deskWidth * rect.width * deskScale(t);
      const height = desk.placedAspect ? width / desk.placedAspect : width * 0.62;
      const valid = mx >= -48 && mx <= rect.width + 48 && my >= -48 && my <= rect.height + 48;
      return { t, px, py, width, height, valid };
    },
    [theme, wide],
  );

  useEffect(() => {
    const findDesk = (id: DeskId) => desks.find((desk) => desk.id === id);

    const finish = () => {
      dragRef.current = null;
      lastPlacementRef.current = null;
      setDrag(null);
      document.body.style.cursor = '';
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    };

    const move = (event: PointerEvent) => {
      const state = dragRef.current;
      if (!state) return;
      if (
        !state.moved &&
        Math.hypot(event.clientX - state.startX, event.clientY - state.startY) < 5
      ) {
        return;
      }
      state.moved = true;
      suppressClickRef.current = true;
      const desk = findDesk(state.id);
      if (!desk) return;
      const placement = computePlacement(event.clientX + state.offsetX, event.clientY, desk);
      if (!placement) return;
      const rect = roomRef.current?.getBoundingClientRect();
      const ghostX = rect
        ? rect.left + placement.px - (desk.anchorX ?? 0.5) * placement.width
        : event.clientX;
      const ghostY = rect
        ? rect.top + placement.py - (desk.anchorY ?? 0.5) * placement.height
        : event.clientY;
      lastPlacementRef.current = placement;
      setDrag({
        id: state.id,
        source: state.source,
        t: placement.t,
        valid: placement.valid,
        ghostX,
        ghostY,
        width: placement.width,
        height: placement.height,
      });
    };

    const up = () => {
      const state = dragRef.current;
      const placement = lastPlacementRef.current;
      if (state && state.moved && placement && placement.valid) {
        if (state.source === 'catalog') setPlaced({ id: state.id, t: placement.t });
        else setPlaced((prev) => (prev ? { ...prev, t: placement.t } : prev));
      }
      finish();
    };

    const cancel = () => finish();

    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && dragRef.current) finish();
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      window.removeEventListener('keydown', key);
    };
  }, [computePlacement, theme, wide]);

  function showToast(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  }

  function beginDrag(event: React.PointerEvent, desk: Desk, source: 'catalog' | 'placed') {
    if (!desk.available || !desk.placedImage) return;
    if (source === 'catalog' && event.pointerType === 'touch') return;
    if (source === 'placed' && placed?.id !== desk.id) return;
    let offsetX = 0;
    if (source === 'placed' && placed) {
      const geometry = placedGeometry(desk, placed.t);
      if (geometry) offsetX = geometry.rect.left + geometry.px - event.clientX;
    }
    suppressClickRef.current = false;
    dragRef.current = {
      id: desk.id,
      source,
      startX: event.clientX,
      startY: event.clientY,
      offsetX,
      moved: false,
    };
    document.body.style.cursor = 'grabbing';
  }

  function handleTileClick(desk: Desk) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (!desk.available || placed?.id === desk.id) return;
    placeDefault(desk);
  }

  function placeDefault(desk: Desk) {
    const rect = roomRef.current?.getBoundingClientRect();
    if (!rect) return;
    const guide = floorGuide(theme);
    setPlaced({ id: desk.id, t: clampDeskT(desk, 0.5, rect, guide) });
  }

  function removePlaced() {
    const id = placed?.id;
    setPlaced(null);
    if (id) {
      const tile = tileRefs.current[id];
      window.requestAnimationFrame(() => tile?.focus());
    }
  }

  function chooseView(nextView: View) {
    setView(nextView);
    if (nextView === 'desk') setDeskOpen(true);
  }

  function resetSetup() {
    setView('room');
    setDeskOpen(false);
    setPlaced(null);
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

  const placedOverlay = (() => {
    if (!placed || !roomSize) return null;
    if (drag && drag.source === 'placed') return null;
    const desk = desks.find((item) => item.id === placed.id);
    if (!desk || !desk.placedImage || !desk.placedAspect) return null;
    const geometry = placedGeometry(desk, placed.t);
    if (!geometry) return null;
    const { left, top, width, height } = geometry;

    return (
      <div key={desk.id}>
        <div
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            left: left + width / 2,
            top: top + height + height * 0.012,
            width: width * 0.92,
            height: Math.max(12, height * 0.14),
            transform: 'translate(-50%, -50%)',
            borderRadius: '50%',
            background:
              'radial-gradient(ellipse at center, rgba(42, 26, 10, 0.38) 0%, rgba(42, 26, 10, 0) 72%)',
          }}
        />
        <div
          className="group pointer-events-auto absolute cursor-grab select-none active:cursor-grabbing"
          style={{
            left,
            top,
            width,
            height,
            touchAction: 'none',
          }}
          onPointerDown={(event) => beginDrag(event, desk, 'placed')}
        >
          <Image
            src={desk.placedImage}
            alt=""
            fill
            sizes="520px"
            draggable={false}
            className="pointer-events-none object-contain"
            style={{ filter: 'drop-shadow(0 8px 10px rgba(45, 28, 12, 0.2))' }}
          />
          <button
            type="button"
            onClick={removePlaced}
            onPointerDown={(event) => event.stopPropagation()}
            aria-label={`Remove ${desk.name}`}
            className="absolute -top-3 -right-3 z-10 flex size-7 items-center justify-center rounded-full bg-white/95 text-[#111111] opacity-0 shadow-[0_2px_10px_rgba(24,14,4,0.28)] ring-1 ring-black/10 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:outline-none [@media(pointer:coarse)]:opacity-100"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>
      </div>
    );
  })();

  return (
    <div
      data-theme={theme}
      className="studio-theme flex min-h-svh flex-col gap-3 bg-studio-page p-3 text-studio-ink transition-colors duration-500 sm:p-4 lg:h-svh lg:overflow-hidden lg:p-5"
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
        <div className="absolute inset-x-0 top-0 h-[44svh] min-h-[300px] lg:inset-0 lg:h-auto lg:min-h-0">
          <div ref={roomRef} className="absolute inset-0" aria-hidden="true">
            <Image
              src="/studio/image-1.png"
              alt=""
              fill
              loading="eager"
              sizes="(max-width: 1204px) 100vw, 1204px"
              className={`object-cover transition-opacity duration-700 ${
                theme === 'day' ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ objectPosition: wide ? '50% 50%' : '36% 50%' }}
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
              style={{ objectPosition: wide ? '50% 50%' : '36% 50%' }}
            />
            <div className="studio-shade absolute inset-x-0 bottom-0" />
          </div>
          <div className="pointer-events-none absolute inset-0 z-10">{placedOverlay}</div>
        </div>

        <div className="h-[44svh] min-h-[300px] shrink-0 lg:hidden" />

        <div className="absolute top-4 right-4 left-4 z-20 flex flex-wrap items-center justify-between gap-2 lg:static lg:col-start-1 lg:flex lg:flex-col lg:items-start lg:justify-start lg:gap-2.5">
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

        <div className="studio-scroll relative z-20 -mt-12 flex flex-col gap-2 px-3 pb-3 lg:col-start-3 lg:mt-0 lg:min-h-0 lg:gap-2 lg:overflow-y-auto lg:p-0">
          <section className="rounded-[18px] bg-studio-surface ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset">
            <button
              type="button"
              onClick={() => setDeskOpen((open) => !open)}
              aria-expanded={deskOpen}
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
                      onClick={() => handleTileClick(desk)}
                      onPointerDown={(event) => beginDrag(event, desk, 'catalog')}
                      disabled={!desk.available}
                      aria-pressed={desk.available ? selected : undefined}
                      className={`group flex flex-col rounded-[12px] text-left focus-visible:ring-2 focus-visible:ring-studio-ink focus-visible:ring-offset-2 focus-visible:ring-offset-transparent focus-visible:outline-none ${
                        desk.available ? 'cursor-grab active:cursor-grabbing' : 'cursor-not-allowed'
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

          <div className="flex items-center gap-2.5 rounded-[18px] bg-studio-surface p-2.5 ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[15px]">
              <ArmchairIcon className="size-6 text-[var(--studio-icon-chair)]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-tight font-semibold text-studio-ink">
                Chair
              </span>
              <span className="mt-0.5 block text-[10px] leading-tight text-studio-muted">
                Quiet support, all day
              </span>
            </span>
            <ChevronDownIcon className="size-[18px] shrink-0 text-studio-soft" />
          </div>

          <div className="flex items-center gap-2.5 rounded-[18px] bg-studio-surface p-2.5 ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[15px]">
              <MonitorIcon className="size-6 text-[var(--studio-icon-monitor)]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-tight font-semibold text-studio-ink">
                Monitor
              </span>
              <span className="mt-0.5 block text-[10px] leading-tight text-studio-muted">
                A wide view, softly lit
              </span>
            </span>
            <ChevronDownIcon className="size-[18px] shrink-0 text-studio-soft" />
          </div>

          <div className="flex items-center gap-2.5 rounded-[18px] bg-studio-surface p-2.5 ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[15px]">
              <LampDeskIcon className="size-6 text-[var(--studio-icon-lighting)]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] leading-tight font-semibold text-studio-ink">
                Lighting
              </span>
              <span className="mt-0.5 block text-[10px] leading-tight text-studio-muted">
                Warm light, on demand
              </span>
            </span>
            <ChevronDownIcon className="size-[18px] shrink-0 text-studio-soft" />
          </div>

          <section className="mt-2 rounded-[18px] bg-studio-surface px-3 py-[11px] ring-1 ring-studio-border backdrop-blur-2xl transition-colors duration-500 ring-inset lg:mt-auto">
            <div className="flex items-end justify-between gap-2">
              <div className="flex flex-col gap-px">
                <span className="text-[10px] text-studio-muted">Setup total</span>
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

      {drag ? (
        <div
          aria-hidden
          className="pointer-events-none fixed z-50"
          style={{
            left: drag.ghostX,
            top: drag.ghostY,
            width: drag.width,
            height: drag.height,
            opacity: drag.valid ? 0.92 : 0.45,
            filter: 'drop-shadow(0 22px 26px rgba(45, 28, 12, 0.3))',
          }}
        >
          <Image
            src={desks.find((desk) => desk.id === drag.id)?.placedImage ?? ''}
            alt=""
            fill
            sizes="520px"
            className="object-contain"
          />
        </div>
      ) : null}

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
