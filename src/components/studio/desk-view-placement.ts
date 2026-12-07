import {
  clamp,
  type DeskFace,
  type DeskGeometry,
  type Point,
  type RoomFloor,
  type RoomSize,
} from './desk-placement';
import {
  CHAIR_CASTER_SPAN_CM,
  chairSurface,
  furnitureImage,
  roomTabletopSurface,
  tabletopSurface,
  type FurnitureItem,
  type FurniturePose,
  type FurnitureSurface,
  type SupportingDesk,
  type TabletopItem,
} from './furniture-placement';
import { offsetOnPlane } from './tabletop-plane';
import { cutoutSource } from './cutout-source.mjs';

type Stage = RoomSize & { left: number; top: number };
export function deskViewFrame(stage: Stage) {
  const width = Math.min(stage.width * 0.83, stage.height * 1.7);
  const center = stage.left + stage.width / 2;
  const bottom = stage.top + stage.height;
  return {
    stage,
    center,
    bottom,
    width,
    left: center - width / 2,
    top: bottom - Math.min(stage.height * 0.3, width * 0.25),
  };
}
type DeskViewFrame = ReturnType<typeof deskViewFrame>;

export function frontDeskGeometry(art: DeskFace, frame: DeskViewFrame, t: number): DeskGeometry {
  return {
    t,
    shear: 0,
    left: frame.left,
    top: frame.top,
    width: frame.width,
    // Only the upper part of the cutout is in shot. Keep its focus target
    // inside the viewport too, so tabbing to the desk cannot reveal its feet.
    height: Math.min((frame.width * art.height) / art.width, frame.bottom - frame.top),
  };
}

export function deskViewImage(item: FurnitureItem) {
  return item.category === 'lamp'
    ? furnitureImage(item)
    : cutoutSource(`/studio/deskview/${item.id}.png`);
}

const frontMonitor = {
  category: 'monitor',
  width: 796,
  height: 509,
  base: { left: 286, right: 510, top: 488, bottom: 509 },
} as const;

function frontTabletop(
  item: TabletopItem,
  floor: RoomFloor,
  desk: SupportingDesk,
  frame: DeskViewFrame,
  pxPerCm: number,
): FurnitureSurface {
  const room = roomTabletopSurface(item, floor, desk);
  const art = desk.art.front;
  const front = tabletopSurface(
    item.category === 'monitor' ? frontMonitor : item,
    { art, geometry: frontDeskGeometry(art, frame, desk.geometry.t) },
    item.category === 'monitor' ? item.widthCm * pxPerCm : item.frontWidthOnDesk * frame.width,
  );
  function fromRoom(pose: FurniturePose) {
    const contact = front.plane.project(room.plane.unproject(pose.contact));
    return { ...front.atContact(contact), position: pose.position };
  }
  function atContact(point: Point) {
    const contact = front.atContact(point).contact;
    const inRoom = room.plane.project(front.plane.unproject(contact));
    // Both photographed bases have to fit. Display the same legal point that
    // will be restored on release, including at a corner of either tabletop.
    return fromRoom(room.atContact(inRoom));
  }
  return {
    defaultPosition: room.defaultPosition,
    at: (position) => fromRoom(room.at(position)),
    accepts: front.accepts,
    atContact,
    nudge(pose, delta) {
      return atContact(offsetOnPlane(front.plane, pose.contact, delta));
    },
  };
}

// The PNGs contain 429/780 and 416/755 native backrest rows respectively.
// Scale using the original wheel spans, never the width of the cropped back.
const backs = {
  'mesh-chair': { width: 451, height: 429, wheelSpan: 710 },
  'upholstered-chair': { width: 565, height: 416, wheelSpan: 836 },
};

// The front corners, rather than the full angled cutout, bound a chair's
// travel at a desk. Keep the desk midpoint as the facing pivot in both views.
function chairStops(left: number, width: number, art?: DeskFace) {
  const start = art ? art.tabletop[3].x / art.width : 0;
  const end = art ? art.tabletop[2].x / art.width : 1;
  return { left: left + start * width, center: left + width / 2, right: left + end * width };
}

function mapChairX(
  x: number,
  from: ReturnType<typeof chairStops>,
  to: ReturnType<typeof chairStops>,
) {
  if (x <= from.left) return to.left;
  if (x >= from.right) return to.right;
  const side = x < from.center ? 'left' : 'right';
  const fraction = (x - from.center) / (from[side] - from.center);
  return to.center + fraction * (to[side] - to.center);
}

function frontChair(
  item: Extract<FurnitureItem, { category: 'chair' }>,
  floor: RoomFloor,
  desk: SupportingDesk | null,
  frame: DeskViewFrame,
  pxPerCm: number,
  saved?: Point,
): FurnitureSurface {
  const room = chairSurface(item, floor, desk);
  const back = backs[item.id];
  const scale = (CHAIR_CASTER_SPAN_CM * pxPerCm) / back.wheelSpan;
  const width = back.width * scale;
  const height = back.height * scale;
  const roomStops = chairStops(
    desk?.geometry.left ?? 0,
    desk?.geometry.width ?? floor.room.width,
    desk?.art,
  );
  const camera = desk ? frame : frame.stage;
  const frontStops = chairStops(camera.left, camera.width, desk?.art.front);
  frontStops.left = Math.max(frontStops.left, frame.stage.left + width / 2);
  frontStops.right = Math.min(frontStops.right, frame.stage.left + frame.stage.width - width / 2);
  function project(contact: Point, position: Point): FurniturePose {
    const x = mapChairX(contact.x, roomStops, frontStops);
    return {
      left: x - width / 2,
      top: frame.bottom - height,
      width,
      height,
      contact: { x, y: frame.bottom },
      position,
    };
  }
  function at(position: Point) {
    const resolved = room.at(position);
    return resolved
      ? project(resolved.contact, resolved.position)
      : project(floor.fromPhoto(position), position);
  }
  function atContact(point: Point) {
    const original = room.at(saved ?? room.defaultPosition);
    const x = mapChairX(point.x, frontStops, roomStops);
    const y = original?.contact.y ?? floor.fromPhoto(saved ?? room.defaultPosition).y;
    const resolved = room.atContact({ x, y }, 'horizontal');
    return resolved && project(resolved.contact, resolved.position);
  }
  return {
    defaultPosition: room.defaultPosition,
    at,
    atContact,
    accepts: (p) =>
      p.x >= frame.stage.left &&
      p.x <= frame.stage.left + frame.stage.width &&
      p.y >= frame.bottom - height &&
      p.y <= frame.bottom,
    nudge(pose, delta) {
      const x = clamp(pose.contact.x + delta.x * frame.width, frontStops.left, frontStops.right);
      return x === pose.contact.x ? null : atContact({ ...pose.contact, x });
    },
  };
}

export function deskViewSurface(
  item: FurnitureItem,
  floor: RoomFloor,
  desk: SupportingDesk | null,
  frame: DeskViewFrame,
  seat?: Point,
): FurnitureSurface | null {
  if (frame.width <= 0 || floor.room.width <= 0 || floor.room.height <= 0) return null;
  const [min, max = min] = desk?.art.catalogWidthsCm ?? [140];
  const pxPerCm = frame.width / ((min + max) / 2);
  if (item.category === 'chair') return frontChair(item, floor, desk, frame, pxPerCm, seat);
  return desk && frontTabletop(item, floor, desk, frame, pxPerCm);
}
