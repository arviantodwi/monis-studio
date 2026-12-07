import { clamp, type Point } from './desk-placement';

type Plane = {
  project: (unit: Point) => Point;
  unproject: (screen: Point) => Point;
};

// The four photographed corners fix the projective transform
// [a b origin.x; c d origin.y; g h 1] from a unit square to the tabletop.
function throughCorners([origin, backRight, frontRight, frontLeft]: Point[]): Plane {
  const dx1 = backRight.x - frontRight.x;
  const dx2 = frontLeft.x - frontRight.x;
  const dy1 = backRight.y - frontRight.y;
  const dy2 = frontLeft.y - frontRight.y;
  const dx3 = origin.x - backRight.x + frontRight.x - frontLeft.x;
  const dy3 = origin.y - backRight.y + frontRight.y - frontLeft.y;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const h = (dx1 * dy3 - dx3 * dy1) / det;
  const a = backRight.x * (1 + g) - origin.x;
  const b = frontLeft.x * (1 + h) - origin.x;
  const c = backRight.y * (1 + g) - origin.y;
  const d = frontLeft.y * (1 + h) - origin.y;
  return {
    project({ x: u, y: v }) {
      const divisor = 1 + g * u + h * v;
      return { x: (a * u + b * v + origin.x) / divisor, y: (c * u + d * v + origin.y) / divisor };
    },
    unproject({ x, y }) {
      const ax = a - x * g;
      const bx = b - x * h;
      const cy = c - y * g;
      const dy = d - y * h;
      const divisor = ax * dy - bx * cy;
      const x0 = x - origin.x;
      const y0 = y - origin.y;
      return { x: (dy * x0 - bx * y0) / divisor, y: (ax * y0 - cy * x0) / divisor };
    },
  };
}

// Map [0, fromCenter, 1] to [0, toCenter, 1], preserving both end stops.
function mapAxis(value: number, fromCenter: number, toCenter: number) {
  const t = clamp(value, 0, 1);
  return t <= fromCenter
    ? (t / fromCenter) * toCenter
    : toCenter + ((t - fromCenter) / (1 - fromCenter)) * (1 - toCenter);
}

export function tabletopPlane(corners: Point[], contactCorners?: Point[]): Plane {
  const top = throughCorners(corners);
  if (!contactCorners) return top;
  // The same lamp foot occupies different fractions of the two photographs.
  // Match its four supported stops and the physical center in both cameras.
  const travel = throughCorners(contactCorners);
  const center = travel.unproject(top.project({ x: 0.5, y: 0.5 }));
  return {
    project({ x, y }) {
      return travel.project({ x: mapAxis(x, 0.5, center.x), y: mapAxis(y, 0.5, center.y) });
    },
    unproject(point) {
      const { x, y } = travel.unproject(point);
      return { x: mapAxis(x, center.x, 0.5), y: mapAxis(y, center.y, 0.5) };
    },
  };
}

export function offsetOnPlane(plane: Plane, contact: Point, delta: Point) {
  const local = plane.unproject(contact);
  return plane.project({ x: local.x + delta.x, y: local.y + delta.y });
}
