import {
  clamp,
  type DeskCutout,
  type DeskFace,
  type DeskGeometry,
  type Point,
  type RoomFloor,
} from './desk-placement';
import { offsetOnPlane, tabletopPlane } from './tabletop-plane';
import { cutoutSource } from './cutout-source.mjs';

// Room View calibration dimensions, not manufacturer specifications.
export const CHAIR_CASTER_SPAN_CM = 72;
const CHAIR_FOREGROUND_GAIN = 0.18;

export const furnitureCatalog = [
  {
    id: 'mesh-chair',
    category: 'chair',
    name: 'Mesh Chair',
    weeklyCents: 1200,
    width: 576,
    height: 894,
  },
  {
    id: 'upholstered-chair',
    category: 'chair',
    name: 'Upholstered Chair',
    weeklyCents: 1600,
    width: 596,
    height: 856,
  },
  {
    id: 'curved-monitor',
    category: 'monitor',
    name: 'Curved Monitor',
    weeklyCents: 1800,
    width: 675,
    height: 542,
    widthCm: 80,
    base: { left: 200, right: 474, top: 521, bottom: 542 },
  },
  {
    id: 'desk-lamp',
    category: 'lamp',
    name: 'Desk Lamp',
    weeklyCents: 400,
    width: 409,
    height: 592,
    // The angled monitor is taller relative to its width. This room span keeps
    // the lamp at the same 3/4 of the monitor's height as in the front photo.
    widthCm: 33.4,
    frontWidthOnDesk: 0.19,
    base: {
      left: 225,
      right: 397,
      top: 552,
      bottom: 592,
      // Outer pixels of the rounded foot in desk-lamp.png, including its
      // antialiased rim. Reflect this profile about the base center so the
      // same contact stays supported when the lamp turns toward the monitor.
      leftRim: [
        [271, 552],
        [261, 553],
        [253, 554],
        [247, 555],
        [242, 556],
        [238, 557],
        [232, 559],
        [228, 561],
        [226, 563],
        [225, 565],
        [225, 580],
        [227, 582],
        [230, 584],
        [232, 585],
        [241, 588],
        [245, 589],
        [250, 590],
        [256, 591],
        [263, 592],
      ],
    },
  },
] as const;

export type FurnitureItem = (typeof furnitureCatalog)[number];

export function furnitureImage(item: FurnitureItem) {
  return cutoutSource(`/studio/furniture/${item.id}.png`);
}
export type TabletopItem = Exclude<FurnitureItem, { category: 'chair' }>;
export type FurnitureCategory = FurnitureItem['category'];
export type FurnitureSelection = Partial<
  Record<FurnitureCategory, Point & { id: FurnitureItem['id'] }>
>;
export type SupportingDesk = { art: DeskCutout; geometry: DeskGeometry };
export type FurniturePose = {
  left: number;
  top: number;
  width: number;
  height: number;
  contact: Point;
  position: Point;
};
export type FurnitureSurface = {
  defaultPosition: Point;
  at: (position: Point) => FurniturePose | null;
  atContact: (contact: Point) => FurniturePose | null;
  accepts: (point: Point) => boolean;
  // A tabletop can handle arrow movement in its own width and depth axes.
  nudge?: (pose: FurniturePose, delta: Point) => FurniturePose | null;
};

export function facesAway(
  category: FurnitureCategory,
  x: number,
  deskX?: number,
  monitorX?: number,
) {
  if (category === 'chair') return deskX !== undefined && x > deskX;
  return category === 'lamp' && monitorX !== undefined && x < monitorX;
}

export function restoreFurniture(raw: unknown, hasDesk: boolean): FurnitureSelection {
  const result: FurnitureSelection = {};
  if (!raw || typeof raw !== 'object') return result;
  for (const item of furnitureCatalog) {
    if (item.category !== 'chair' && !hasDesk) continue;
    const entry: unknown = Reflect.get(raw, item.category);
    if (!entry || typeof entry !== 'object' || !('id' in entry) || entry.id !== item.id) continue;
    if (!('x' in entry) || typeof entry.x !== 'number' || !Number.isFinite(entry.x)) continue;
    if (!('y' in entry) || typeof entry.y !== 'number' || !Number.isFinite(entry.y)) continue;
    result[item.category] = { id: item.id, x: clamp(entry.x, 0, 1), y: clamp(entry.y, 0, 1) };
  }
  return result;
}

type DeskProjection = { art: DeskFace; geometry: DeskGeometry };

function onDesk({ art, geometry }: DeskProjection, point: Point): Point {
  const scale = geometry.width / art.width;
  return {
    x: geometry.left + scale * point.x,
    y: geometry.top + scale * (point.y + geometry.shear * point.x),
  };
}

// Range of Y along all edges intersecting this vertical line. The surface is
// convex, so everything between the two intersections is on the tabletop.
function verticalSlice(corners: Point[], x: number) {
  let top = Infinity;
  let bottom = -Infinity;
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % corners.length];
    if (x < Math.min(a.x, b.x) || x > Math.max(a.x, b.x) || a.x === b.x) continue;
    const y = a.y + (b.y - a.y) * ((x - a.x) / (b.x - a.x));
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { top, bottom };
}

type TabletopBase = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  leftRim?: readonly (readonly [x: number, y: number])[];
};

export function baseContactPoints(base: TabletopBase): Point[] {
  const leftRim = base.leftRim ?? [
    [base.left, base.top],
    [base.left, base.bottom],
  ];
  return leftRim.flatMap(([x, y]) => [
    { x, y },
    { x: base.left + base.right - x, y },
  ]);
}

// Shift each edge inward just enough to fit the outermost point of the base.
// Intersections of successive shifted edges bound all legal base centers.
function insetForBase(corners: Point[], offsets: Point[]) {
  const edges = corners.map((a, i) => {
    const b = corners[(i + 1) % corners.length];
    const nx = a.y - b.y;
    const ny = b.x - a.x;
    return {
      nx,
      ny,
      c: nx * a.x + ny * a.y - Math.min(...offsets.map((p) => nx * p.x + ny * p.y)),
    };
  });
  return edges.map((b, i) => {
    const a = edges[(i + edges.length - 1) % edges.length];
    const det = a.nx * b.ny - b.nx * a.ny;
    return { x: (a.c * b.ny - b.c * a.ny) / det, y: (a.nx * b.c - b.nx * a.c) / det };
  });
}

// Bring an off-desk pointer back to the wood before undoing perspective.
// A pointer far above the desk can even cross the projection's horizon.
function closestPointOnTabletop(point: Point, corners: Point[]) {
  let closest = point;
  let bestDistance = Infinity;
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % corners.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const x = point.x - a.x;
    const y = point.y - a.y;
    if (dx * y >= dy * x) continue;
    const t = clamp((x * dx + y * dy) / (dx * dx + dy * dy), 0, 1);
    const candidate = { x: a.x + t * dx, y: a.y + t * dy };
    const distance = Math.hypot(candidate.x - point.x, candidate.y - point.y);
    if (distance < bestDistance) {
      closest = candidate;
      bestDistance = distance;
    }
  }
  return closest;
}

export function tabletopSurface(
  item: {
    category: TabletopItem['category'];
    width: number;
    height: number;
    base: TabletopBase;
  },
  desk: DeskProjection,
  width: number,
) {
  const top = desk.art.tabletop.map((p) => onDesk(desk, p));
  const scale = width / item.width;
  const base = item.base;
  const centerX = ((base.left + base.right) / 2) * scale;
  const centerY = ((base.top + base.bottom) / 2) * scale;
  const offsets = baseContactPoints(base).map((p) => ({
    x: p.x * scale - centerX,
    y: p.y * scale - centerY,
  }));
  const inset = insetForBase(top, offsets);
  const plane = tabletopPlane(top, item.category === 'lamp' ? inset : undefined);
  const left = Math.min(...inset.map((p) => p.x));
  const right = Math.max(...inset.map((p) => p.x));
  function at(requested: Point): FurniturePose {
    const position = { x: clamp(requested.x, 0, 1), y: clamp(requested.y, 0, 1) };
    const x = clamp(left + position.x * (right - left), left, right);
    const slice = verticalSlice(inset, x);
    const y = slice.top + position.y * (slice.bottom - slice.top);
    return {
      left: x - centerX,
      top: y - centerY,
      width,
      height: item.height * scale,
      contact: { x, y },
      position,
    };
  }
  function atContact(requested: Point) {
    let point = requested;
    if (item.category === 'lamp') {
      const onTop = closestPointOnTabletop(requested, top);
      // The lamp's unit coordinates stop independently at each rim limit.
      // A drop on a wood corner therefore seats the base against both edges.
      point = plane.project(plane.unproject(onTop));
    }
    const x = clamp(point.x, left, right);
    const slice = verticalSlice(inset, x);
    return at({
      x: (x - left) / (right - left),
      y: slice.bottom - slice.top > 1e-8 ? (point.y - slice.top) / (slice.bottom - slice.top) : 0.5,
    });
  }
  return {
    corners: top,
    plane,
    defaultPosition: { x: item.category === 'monitor' ? 0.35 : 0.9, y: 0.45 },
    at,
    atContact,
    nudge:
      item.category === 'lamp'
        ? (pose: FurniturePose, delta: Point) =>
            atContact(offsetOnPlane(plane, pose.contact, delta))
        : undefined,
    accepts(point: Point) {
      const nearest = closestPointOnTabletop(point, top);
      // Accept a hit exactly on a projected edge despite subpixel rounding.
      return Math.hypot(point.x - nearest.x, point.y - nearest.y) <= 1e-7;
    },
  };
}

// Extent of a photographed boundary under a span of wheels. Include both
// endpoints of a vertical step and any peaks between the outermost casters.
function heightsBetween(line: readonly Point[], left: number, right: number) {
  let back = Infinity;
  let front = -Infinity;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    if (a.x > right || b.x < left) continue;
    const slope = a.x === b.x ? 0 : (b.y - a.y) / (b.x - a.x);
    const y1 = a.y + slope * Math.max(0, left - a.x);
    const y2 = b.y - slope * Math.max(0, b.x - right);
    back = Math.min(back, y1, y2);
    front = Math.max(front, y1, y2);
  }
  return { back, front };
}

export function chairSurface(
  item: Extract<FurnitureItem, { category: 'chair' }>,
  floor: RoomFloor,
  desk: SupportingDesk | null,
) {
  const { width } = floor.room;
  // Use the middle of the wall so moving a desk doesn't resize a stationary
  // chair. Reserve the full foreground footprint when checking clearance.
  const widthAtWall = floor.deskPixelsPerCm(0.5) * CHAIR_CASTER_SPAN_CM;
  const aspect = item.width / item.height;
  const maxHeight = Math.min(floor.bottom, (widthAtWall * (1 + CHAIR_FOREGROUND_GAIN)) / aspect);
  const maxWidth = maxHeight * aspect;
  const radius = maxWidth / 2;
  const wheelDepth = maxHeight * 0.15;
  // Tuck the chair toward the desk; only a hand's width of daylight remains.
  const clearance = maxWidth * 0.05;
  const deskFront = desk?.art.floorFront.map((p) => onDesk(desk, p)) ?? [];
  const firstX = Math.max(0, floor.upper[0].x) + radius;
  const lastX = Math.min(width, floor.upper[floor.upper.length - 1].x) - radius;

  function nearestY(x: number, y: number) {
    const floorY = heightsBetween(floor.upper, x - radius, x + radius).front;
    const foregroundY = heightsBetween(floor.foreground, x - radius, x + radius).back;
    const reach = radius + clearance;
    const deskY = heightsBetween(deskFront, x - reach, x + reach).front;
    const minY = Math.max(maxHeight, floorY + wheelDepth, deskY + wheelDepth + clearance);
    const maxY = Math.min(floor.bottom, foregroundY);
    return minY <= maxY ? clamp(y, minY, maxY) : null;
  }

  function clearContact(point: Point, horizontal: boolean): Point | null {
    const x = clamp(point.x, firstX, lastX);
    const y = Math.min(point.y, floor.bottom);
    const preferredY = nearestY(x, y);
    // Desk View edits only X: keep that X whenever the wheels fit, adjusting depth as needed.
    if (preferredY !== null && (horizontal || preferredY === y)) return { x, y: preferredY };
    let closest = preferredY === null ? null : { x, y: preferredY };
    let bestDistance = closest ? Math.abs(closest.y - y) : Infinity;
    function consider(candidateX: number, candidateY: number) {
      const distance = horizontal
        ? Math.abs(candidateX - x)
        : Math.hypot(candidateX - x, candidateY - y);
      if (distance < bestDistance) {
        closest = { x: candidateX, y: candidateY };
        bestDistance = distance;
      }
    }

    // The step, room crop or desk can leave too little floor at this X. Try
    // the sides of each obstruction and keep the nearest usable position.
    const candidates = [firstX, lastX];
    for (const p of [...floor.upper, ...floor.foreground])
      candidates.push(p.x - radius - 0.01, p.x + radius + 0.01);
    for (const p of deskFront)
      candidates.push(p.x - radius - clearance - 0.01, p.x + radius + clearance + 0.01);
    if (horizontal) {
      // A usable strip can begin halfway along a sloping foot or floor edge,
      // where the back wheels first clear it with the chair at the bottom.
      for (const [edge, span, limitY] of [
        [floor.upper, radius, floor.bottom - wheelDepth],
        [deskFront, radius + clearance, floor.bottom - wheelDepth - clearance],
      ] as const) {
        for (let i = 1; i < edge.length; i++) {
          const a = edge[i - 1];
          const b = edge[i];
          const startsBlocked = a.y > limitY;
          const endsBlocked = b.y > limitY;
          if (startsBlocked === endsBlocked) continue;
          const crossing = a.x + ((b.x - a.x) * (limitY - a.y)) / (b.y - a.y);
          candidates.push(crossing + (startsBlocked ? span + 0.01 : -span - 0.01));
        }
      }
    }
    for (const candidate of candidates) {
      let clearX = clamp(candidate, firstX, lastX);
      const candidateY = nearestY(clearX, y);
      if (candidateY === null) continue;
      consider(clearX, candidateY);
      if (preferredY === null) {
        // Close the gap up to the last X where the entire wheel base fits.
        let blocked = x;
        for (let i = 0; i < 12; i++) {
          const mid = (clearX + blocked) / 2;
          const clearY = nearestY(mid, y);
          if (clearY === null) blocked = mid;
          else {
            clearX = mid;
            consider(mid, clearY);
          }
        }
      }
    }
    return closest;
  }
  function atContact(point: Point, axis?: 'horizontal'): FurniturePose | null {
    const contact = clearContact(point, axis === 'horizontal');
    if (!contact) return null;
    const back = heightsBetween(floor.upper, contact.x, contact.x).front;
    const depth = clamp((contact.y - back) / Math.max(1, floor.bottom - back), 0, 1);
    const chairWidth =
      (maxWidth * (1 + CHAIR_FOREGROUND_GAIN * depth)) / (1 + CHAIR_FOREGROUND_GAIN);
    const chairHeight = (chairWidth * item.height) / item.width;
    return {
      left: contact.x - chairWidth / 2,
      top: contact.y - chairHeight,
      width: chairWidth,
      height: chairHeight,
      contact,
      position: floor.toPhoto(contact),
    };
  }
  const defaultContact = desk
    ? { x: deskFront[0].x - radius * 0.65, y: deskFront[0].y + wheelDepth + clearance }
    : { x: width * 0.38, y: floor.bottom - wheelDepth };
  return {
    defaultPosition: floor.toPhoto(defaultContact),
    at: (position) => atContact(floor.fromPhoto(position)),
    atContact,
    accepts: (p) =>
      floor.containsFloor(p) &&
      p.y <= heightsBetween(floor.foreground, p.x, p.x).back &&
      p.y >= heightsBetween(deskFront, p.x, p.x).front + clearance,
  } satisfies FurnitureSurface;
}

export function roomTabletopSurface(item: TabletopItem, floor: RoomFloor, desk: SupportingDesk) {
  return tabletopSurface(item, desk, item.widthCm * floor.deskPixelsPerCm(desk.geometry.t));
}

export function furnitureSurface(
  item: FurnitureItem,
  floor: RoomFloor,
  desk: SupportingDesk | null,
): FurnitureSurface | null {
  if (floor.room.width <= 0 || floor.room.height <= 0) return null;
  if (item.category === 'chair') return chairSurface(item, floor, desk);
  return desk && roomTabletopSurface(item, floor, desk);
}
