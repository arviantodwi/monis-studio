import {
  clamp,
  type DeskCutout,
  type DeskGeometry,
  type Point,
  type RoomFloor,
} from './desk-placement';

// Room View calibration dimensions, not manufacturer specifications.
const CHAIR_CASTER_SPAN_CM = 72;
const CHAIR_FOREGROUND_GAIN = 0.18;

export const furnitureCatalog = [
  { id: 'mesh-chair', category: 'chair', name: 'Mesh Chair', width: 576, height: 894 },
  {
    id: 'upholstered-chair',
    category: 'chair',
    name: 'Upholstered Chair',
    width: 596,
    height: 856,
  },
  {
    id: 'curved-monitor',
    category: 'monitor',
    name: 'Curved Monitor',
    width: 675,
    height: 542,
    widthCm: 80,
    base: { left: 200, right: 474, top: 521, bottom: 542 },
  },
  {
    id: 'desk-lamp',
    category: 'lamp',
    name: 'Desk Lamp',
    width: 409,
    height: 592,
    widthOnDesk: 0.19,
    base: { left: 223, right: 400, top: 550, bottom: 592 },
  },
] as const;

export type FurnitureItem = (typeof furnitureCatalog)[number];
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
type FurnitureSurface = {
  defaultPosition: Point;
  at: (position: Point) => FurniturePose | null;
  atContact: (contact: Point) => FurniturePose | null;
  accepts: (point: Point) => boolean;
};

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

function onDesk({ art, geometry }: SupportingDesk, point: Point): Point {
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

// Shift each edge inward just enough to fit every corner of the item's base.
// Intersections of successive shifted edges bound all legal base centers.
function insetForBase(corners: Point[], halfWidth: number, halfHeight: number) {
  const edges = corners.map((a, i) => {
    const b = corners[(i + 1) % corners.length];
    const nx = a.y - b.y;
    const ny = b.x - a.x;
    return {
      nx,
      ny,
      c: nx * a.x + ny * a.y + Math.abs(nx) * halfWidth + Math.abs(ny) * halfHeight,
    };
  });
  return edges.map((b, i) => {
    const a = edges[(i + edges.length - 1) % edges.length];
    const det = a.nx * b.ny - b.nx * a.ny;
    return { x: (a.c * b.ny - b.c * a.ny) / det, y: (a.nx * b.c - b.nx * a.c) / det };
  });
}

function tabletopSurface(
  item: Exclude<FurnitureItem, { category: 'chair' }>,
  desk: SupportingDesk,
  width: number,
): FurnitureSurface {
  const top = desk.art.tabletop.map((p) => onDesk(desk, p));
  const scale = width / item.width;
  const base = item.base;
  const centerX = ((base.left + base.right) / 2) * scale;
  const centerY = ((base.top + base.bottom) / 2) * scale;
  const inset = insetForBase(
    top,
    ((base.right - base.left) * scale) / 2,
    ((base.bottom - base.top) * scale) / 2,
  );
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
  function atContact(point: Point) {
    const x = clamp(point.x, left, right);
    const slice = verticalSlice(inset, x);
    return at({
      x: (x - left) / (right - left),
      y: slice.bottom - slice.top > 1e-8 ? (point.y - slice.top) / (slice.bottom - slice.top) : 0.5,
    });
  }
  return {
    defaultPosition: { x: item.category === 'monitor' ? 0.35 : 0.9, y: 0.45 },
    at,
    atContact,
    accepts(point) {
      const slice = verticalSlice(top, point.x);
      return point.y >= slice.top && point.y <= slice.bottom;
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

function chairSurface(
  item: Extract<FurnitureItem, { category: 'chair' }>,
  floor: RoomFloor,
  desk: SupportingDesk | null,
): FurnitureSurface {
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

  function clearContact(point: Point): Point | null {
    const x = clamp(point.x, firstX, lastX);
    const y = Math.min(point.y, floor.bottom);
    const preferredY = nearestY(x, y);
    if (preferredY === y) return { x, y };
    let closest = preferredY === null ? null : { x, y: preferredY };
    let bestDistance = closest ? Math.abs(closest.y - y) : Infinity;
    function consider(candidateX: number, candidateY: number) {
      const distance = Math.hypot(candidateX - x, candidateY - y);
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
  function atContact(point: Point): FurniturePose | null {
    const contact = clearContact(point);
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
  };
}

export function furnitureSurface(
  item: FurnitureItem,
  floor: RoomFloor,
  desk: SupportingDesk | null,
): FurnitureSurface | null {
  if (floor.room.width <= 0 || floor.room.height <= 0) return null;
  if (item.category === 'chair') return chairSurface(item, floor, desk);
  if (!desk) return null;
  const width =
    item.category === 'monitor'
      ? item.widthCm * floor.deskPixelsPerCm(desk.geometry.t)
      : desk.geometry.width * item.widthOnDesk;
  return tabletopSurface(item, desk, width);
}
