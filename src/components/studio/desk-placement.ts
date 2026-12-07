import roomPhotos from './room-photos.json';
import { cutoutSource } from './cutout-source.mjs';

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
// The cleaned cutouts keep the calibrated source canvases and contact points.
export const deskCutouts = {
  oak: {
    image: cutoutSource('/studio/desks/placed-oak.png'),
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
      image: cutoutSource('/studio/deskview/oak.png'),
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
    image: cutoutSource('/studio/desks/placed-chalk.png'),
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
      image: cutoutSource('/studio/deskview/chalk.png'),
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

const DESK_PHOTO_WIDTH_FRACTION = 0.32;
// Native pixels in the aligned 2752 × 1536 photos. The rear pads follow the
// shared wall/floor seam, between the door reveal and the raised step.
const wallAxis = [
  [1009, 1172],
  [2194, 1353],
] as const;
const floorEdge = [
  [0, 1348],
  [900, 1171],
  [942, 1182],
  [1005, 1171],
  ...wallAxis,
  [2194, 1415],
  [2752, 1514],
] as const;

// The nearest casters can reach the upper silhouette of the throw and ottoman.
const foreground = [
  [104, 1536],
  [154, 1523],
  [174, 1509],
  [177, 1492],
  [188, 1484],
  [213, 1482],
  [213, 1407],
  [221, 1396],
  [248, 1382],
  [362, 1352],
  [438, 1335],
  [475, 1330],
  [498, 1332],
  [563, 1352],
  [640, 1377],
  [684, 1396],
  [701, 1410],
  [704, 1426],
  [704, 1536],
] as const;

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function legacyWallPosition(imageX: number) {
  // Old x-based desk saves used these stops in the original Pencil guide.
  return (imageX * roomPhotos.guide.width - 495.5) / (1078 - 495.5);
}

function floorY(x: number) {
  for (let i = 1; i < floorEdge.length; i++) {
    const [x0, y0] = floorEdge[i - 1];
    const [x1, y1] = floorEdge[i];
    if (x <= x1 && x1 > x0) return y0 + (y1 - y0) * ((x - x0) / (x1 - x0));
  }
  return floorEdge[floorEdge.length - 1][1];
}

// object-position percentages used by both the photographed scene and its projections.
export function backdropPosition(deskView: boolean, wide: boolean) {
  if (deskView) return { x: wide ? 55 : 100, y: 69 };
  return { x: wide ? 50 : 36, y: 100 };
}

export function fitStudioPhoto(room: RoomSize, deskView: boolean, wide: boolean) {
  const { width, height } = deskView ? roomPhotos.wallNative : roomPhotos.native;
  const position = backdropPosition(deskView, wide);
  const scale = Math.max(room.width / width, room.height / height);
  return {
    scale,
    width: width * scale,
    left: ((room.width - width * scale) * position.x) / 100,
    top: ((room.height - height * scale) * position.y) / 100,
  };
}

export function wallSwitchBounds(room: RoomSize, wide: boolean) {
  const photo = fitStudioPhoto(room, false, wide);
  const plate = roomPhotos.wallSwitch;
  const left = Math.max(0, photo.left + plate.left * photo.scale);
  const top = Math.max(0, photo.top + plate.top * photo.scale);
  const right = Math.min(room.width, photo.left + plate.right * photo.scale);
  const bottom = Math.min(room.height, photo.top + plate.bottom * photo.scale);
  if (right <= left || bottom <= top) return null;
  return { left, top, width: right - left, height: bottom - top };
}

function projectRoom(room: RoomSize, wide: boolean) {
  const photo = fitStudioPhoto(room, false, wide);
  const project = ([x, y]: readonly [number, number]) => ({
    x: photo.left + x * photo.scale,
    y: photo.top + y * photo.scale,
  });
  function containsFloor(point: Point) {
    const x = (point.x - photo.left) / photo.scale;
    return (
      point.x >= 0 &&
      point.x <= room.width &&
      point.y >= 0 &&
      point.y >= photo.top + floorY(x) * photo.scale &&
      point.y <= room.height
    );
  }
  // Chair saves are normalized to the original guide. Its width matches the
  // photo; its uncropped height extends equally above and below the new frame.
  const savedHeight = (photo.width * roomPhotos.guide.height) / roomPhotos.guide.width;
  const savedTop = photo.top + (roomPhotos.native.height * photo.scale - savedHeight) / 2;
  function fromPhoto(position: Point) {
    return {
      x: photo.left + position.x * photo.width,
      y: savedTop + position.y * savedHeight,
    };
  }
  function toPhoto(point: Point) {
    return {
      x: (point.x - photo.left) / photo.width,
      y: (point.y - savedTop) / savedHeight,
    };
  }
  return {
    room,
    deskReferenceWidth: DESK_PHOTO_WIDTH_FRACTION * (wide ? photo.width : room.width),
    wall: wallAxis.map(project),
    upper: floorEdge.map(project),
    foreground: foreground.map(project),
    bottom: room.height,
    containsFloor,
    fromPhoto,
    toPhoto,
  };
}

export function createWallPlacement(art: DeskCutout, room: RoomSize, wide: boolean) {
  return wallPlacement(art, projectRoom(room, wide));
}

function wallPlacement(art: DeskCutout, floor: ReturnType<typeof projectRoom>) {
  const { room, wall, bottom, containsFloor } = floor;
  const [{ x: wallLeft, y: wallTop }, end] = wall;
  const span = end.x - wallLeft;
  const rise = end.y - wallTop;
  const leftLimit = Math.max(0, wallLeft);
  const rightLimit = Math.min(room.width, end.x);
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
  // The rear pads to the highest tabletop edge span at most 0.44 desk widths;
  // the 80 cm monitor extends another 0.45 above it. Keep this headroom at
  // both ends on ultrawide crops, even before a monitor is added.
  const headroom = Math.max(aboveAnchor, 0.89 * art.width);
  const unit = Math.min(
    floor.deskReferenceWidth / art.width,
    wallTop / (leftScale * headroom),
    end.y / (rightScale * headroom),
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
      (sum, wall) => sum + (wall?.geometry(t).width ?? floor.deskReferenceWidth),
      0,
    );
    return totalWidthPx / totalWidthCm;
  }
  return { ...floor, deskPixelsPerCm };
}

export type RoomFloor = ReturnType<typeof createRoomFloor>;
