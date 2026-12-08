import { cutoutSource } from './cutout-source.mjs';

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
