import roomPhotos from './room-photos.json';

export type Theme = 'day' | 'night';
export type Point = { x: number; y: number };
export type RoomSize = { width: number; height: number };
export type DeskGeometry = RoomSize & { t: number; left: number; top: number; shear: number };
export type DeskFace = {
  image: string;
  width: number;
  height: number;
  // Clockwise from the back left, measured on the upper face (above the trim).
  tabletop: readonly [Point, Point, Point, Point];
};
export type DeskCutout = DeskFace & {
  front: DeskFace;
  catalogWidthsCm: readonly [number, number?];
  leftRearFoot: Point;
  rightRearFoot: Point;
  // Floor silhouette beneath the overhang, from the front left to the back right.
  floorFront: readonly [Point, Point, Point];
};

// Source pixels: the outer edge of the left rear pad and the right rear pad
// where each meets the floor. Both tabletops end at the right image edge.
// Every cutout is trimmed edge-to-edge: content touches all four canvas
// edges, so remeasure after replacing an asset.
export const deskCutouts = {
  oak: {
    image: '/studio/desks/placed-oak.png',
    width: 796,
    height: 495,
    catalogWidthsCm: [120, 160],
    leftRearFoot: { x: 309, y: 320 },
    rightRearFoot: { x: 723, y: 400 },
    tabletop: [
      { x: 272, y: 2 },
      { x: 790, y: 32 },
      { x: 550, y: 66 },
      { x: 5, y: 27 },
    ],
    floorFront: [
      { x: 0, y: 375 },
      { x: 550, y: 495 },
      { x: 796, y: 414 },
    ],
    front: {
      image: '/studio/deskview/oak.png',
      width: 894,
      height: 505,
      tabletop: [
        { x: 101, y: 2 },
        { x: 793, y: 2 },
        { x: 888, y: 39 },
        { x: 5, y: 39 },
      ],
    },
  },
  chalk: {
    image: '/studio/desks/placed-chalk.png',
    width: 941,
    height: 542,
    catalogWidthsCm: [140],
    leftRearFoot: { x: 338, y: 363 },
    rightRearFoot: { x: 882, y: 456 },
    tabletop: [
      { x: 275, y: 2 },
      { x: 936, y: 39 },
      { x: 716, y: 84 },
      { x: 6, y: 34 },
    ],
    floorFront: [
      { x: 0, y: 397 },
      { x: 716, y: 542 },
      { x: 941, y: 467 },
    ],
    front: {
      image: '/studio/deskview/chalk.png',
      width: 1000,
      height: 564,
      tabletop: [
        { x: 88, y: 2 },
        { x: 911, y: 2 },
        { x: 996, y: 52 },
        { x: 6, y: 52 },
      ],
    },
  },
} as const satisfies Record<string, DeskCutout>;

const modeledDesks = Object.values(deskCutouts);

// Both backgrounds share the Day guide. Its yellow floor polygon and red wall
// axis are in the same coordinate system as existing saved setups.
const { width: PHOTO_WIDTH, height: PHOTO_HEIGHT } = roomPhotos.guide;
const DESK_ROOM_WIDTH_FRACTION = 0.32;
const roomGuide = {
  wall: [495.5, 1078],
  upper: [
    [-0.5, 664.5],
    [442, 578],
    [462.5, 583.5],
    [493.5, 578],
    [1078, 667],
    [1078, 697],
    [1352, 746],
  ],
  bottom: 760,
} as const;

// Upper silhouette of the ottoman and throw cropped into the foreground of
// both photos. Floor behind them is usable; wheels cannot cover the props.
const foreground = [
  [42, 760],
  [82, 748],
  [88, 732],
  [104, 731],
  [104, 693],
  [112, 686],
  [178, 665],
  [229, 656],
  [244, 656],
  [314, 676],
  [341, 687],
  [349, 699],
  [349, 760],
] as const;

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function legacyWallPosition(imageX: number) {
  const [start, end] = roomGuide.wall;
  return (imageX * PHOTO_WIDTH - start) / (end - start);
}

function floorY(x: number) {
  const { upper } = roomGuide;
  for (let i = 1; i < upper.length; i++) {
    const [x0, y0] = upper[i - 1];
    const [x1, y1] = upper[i];
    if (x <= x1 && x1 > x0) return y0 + (y1 - y0) * ((x - x0) / (x1 - x0));
  }
  return upper[upper.length - 1][1];
}

// Match StudioBackdrop's bottom-aligned object-cover fit in Room View.
function fitRoomPhoto(room: RoomSize, wide: boolean) {
  const { width, height } = roomPhotos.native;
  const scale = Math.max(room.width / width, room.height / height);
  return {
    scale,
    left: (room.width - width * scale) * (wide ? 0.5 : 0.36),
    top: room.height - height * scale,
  };
}

export function wallSwitchBounds(room: RoomSize, wide: boolean) {
  const photo = fitRoomPhoto(room, wide);
  const plate = roomPhotos.wallSwitch;
  const left = Math.max(0, photo.left + plate.left * photo.scale);
  const top = Math.max(0, photo.top + plate.top * photo.scale);
  const right = Math.min(room.width, photo.left + plate.right * photo.scale);
  const bottom = Math.min(room.height, photo.top + plate.bottom * photo.scale);
  if (right <= left || bottom <= top) return null;
  return { left, top, width: right - left, height: bottom - top };
}

function projectRoom(room: RoomSize, wide: boolean) {
  const { scale, left: photoLeft, top } = fitRoomPhoto(room, wide);
  // The photos match the guide width and crop ~2.75 native rows off each end.
  const guideScale = roomPhotos.native.width / PHOTO_WIDTH;
  const guideTop = (roomPhotos.native.height - PHOTO_HEIGHT * guideScale) / 2;
  const photoScale = guideScale * scale;
  const photoTop = top + guideTop * scale;
  const bottom = Math.min(room.height, photoTop + roomGuide.bottom * photoScale);
  const project = ([x, y]: readonly [number, number]) => ({
    x: photoLeft + x * photoScale,
    y: photoTop + y * photoScale,
  });
  const upper = roomGuide.upper.map(project);
  function containsFloor(point: Point) {
    const x = (point.x - photoLeft) / photoScale;
    return (
      point.x >= 0 &&
      point.x <= room.width &&
      point.y >= 0 &&
      point.x >= upper[0].x &&
      point.x <= upper[upper.length - 1].x &&
      // The red stroke and yellow floor edge differ by less than one source pixel.
      point.y >= photoTop + (floorY(x) - 1) * photoScale &&
      point.y <= bottom
    );
  }
  function fromPhoto(position: Point) {
    return {
      x: photoLeft + position.x * PHOTO_WIDTH * photoScale,
      y: photoTop + position.y * PHOTO_HEIGHT * photoScale,
    };
  }
  function toPhoto(point: Point) {
    return {
      x: (point.x - photoLeft) / (PHOTO_WIDTH * photoScale),
      y: (point.y - photoTop) / (PHOTO_HEIGHT * photoScale),
    };
  }
  return {
    room,
    upper,
    foreground: foreground.map(project),
    bottom,
    photoScale,
    photoLeft,
    photoTop,
    containsFloor,
    fromPhoto,
    toPhoto,
  };
}

export function createWallPlacement(art: DeskCutout, room: RoomSize, wide: boolean) {
  return wallPlacement(art, projectRoom(room, wide));
}

function wallPlacement(art: DeskCutout, floor: ReturnType<typeof projectRoom>) {
  const { room, photoScale, photoLeft, photoTop, bottom, containsFloor } = floor;
  const [start, end] = roomGuide.wall;
  const wallLeft = photoLeft + start * photoScale;
  const span = (end - start) * photoScale;
  const leftLimit = Math.max(0, wallLeft);
  const rightLimit = Math.min(room.width, wallLeft + span);
  const wallTop = photoTop + floorY(start) * photoScale;
  const rise = (floorY(end) - floorY(start)) * photoScale;
  if (rightLimit <= leftLimit || wallTop <= 0) return null;

  const { leftRearFoot: leftRear, rightRearFoot: rightRear } = art;
  const anchorX = (leftRear.x + rightRear.x) / 2;
  const anchorY = (leftRear.y + rightRear.y) / 2;
  // Match the angle between the rear pads to the wall without tilting the legs.
  // In source pixels the vertical transform is y' = y + shear * x.
  const shear = rise / span - (rightRear.y - leftRear.y) / (rightRear.x - leftRear.x);
  const anchorAfterShear = anchorY + shear * anchorX;
  const aboveAnchor = anchorAfterShear - Math.min(0, shear * art.width);
  const belowAnchor = art.height + Math.max(0, shear * art.width) - anchorAfterShear;
  const leftScale = 0.88;
  const rightScale = 1.06;
  // Keep the whole height visible even when the room photo is cropped.
  const unit = Math.min(
    (DESK_ROOM_WIDTH_FRACTION * room.width) / art.width,
    wallTop / (leftScale * aboveAnchor),
    (bottom - wallTop - rise) / (rightScale * belowAnchor),
    (rightLimit - leftLimit) / (rightScale * (art.width - leftRear.x)),
  );
  if (unit <= 0) return null;
  const scaleAt = (t: number) => unit * (leftScale + (rightScale - leftScale) * t);
  const wallY = (t: number) => wallTop + rise * t;

  // Each landmark's X is linear in t, including the change in perspective scale.
  function tAtContact(imageX: number, screenX: number) {
    const offset = imageX - anchorX;
    const first = wallLeft + offset * scaleAt(0);
    const last = wallLeft + span + offset * scaleAt(1);
    return (screenX - first) / (last - first);
  }

  const minT = tAtContact(leftRear.x, leftLimit);
  const maxT = tAtContact(art.width, rightLimit);
  function geometry(requestedT: number): DeskGeometry {
    const t = clamp(requestedT, minT, maxT);
    const scale = scaleAt(t);
    return {
      t,
      left: wallLeft + t * span - anchorX * scale,
      top: wallY(t) - anchorAfterShear * scale,
      width: art.width * scale,
      height: art.height * scale,
      shear,
    };
  }

  function positionAtX(pointerX: number, imageX = anchorX) {
    return clamp(tAtContact(imageX, pointerX), minT, maxT);
  }

  return { geometry, positionAtX, containsFloor };
}

export function createRoomFloor(
  room: RoomSize,
  wide: boolean,
  availableDesks: readonly DeskCutout[] = modeledDesks,
) {
  const floor = projectRoom(room, wide);
  // A chair can still be placed in an empty room, even with every desk out of stock.
  const references = availableDesks.length ? availableDesks : modeledDesks;
  const walls = references.map((art) => wallPlacement(art, floor));
  const totalWidthCm = references.reduce(
    (sum, { catalogWidthsCm: [min, max = min] }) => sum + (min + max) / 2,
    0,
  );
  function deskPixelsPerCm(t: number) {
    // Mean projected width / mean catalog width. If the crop hides the whole
    // wall, use the desk's normal room width as the chair's scale reference.
    const totalWidthPx = walls.reduce(
      (sum, wall) => sum + (wall?.geometry(t).width ?? DESK_ROOM_WIDTH_FRACTION * room.width),
      0,
    );
    return totalWidthPx / totalWidthCm;
  }
  return { ...floor, deskPixelsPerCm };
}

export type RoomFloor = ReturnType<typeof createRoomFloor>;
