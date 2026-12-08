import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { beforeAll, expect, it } from 'vite-plus/test';
import { deskCutouts, type Point } from '@/config/studio/desk-cutouts';
import { furnitureCatalog } from '@/config/studio/furniture';
import { createRoomFloor, createWallPlacement } from './desk-placement';
import { deskViewFrame, deskViewSurface, frontDeskGeometry } from './desk-view-placement';
import {
  roomTabletopSurface,
  type FurniturePose,
  type FurnitureSurface,
} from './furniture-placement';

const lamp = furnitureCatalog.find((item) => item.category === 'lamp')!;
type Camera = { surface: FurnitureSurface; corners: Point[] };
let rim: Point[];

beforeAll(async () => {
  const load = createRequire(import.meta.url);
  const sharp = createRequire(load.resolve('next/package.json'))('sharp');
  const png = readFileSync(
    new URL('../../../public/studio/furniture/desk-lamp.png', import.meta.url),
  );
  const alpha: Buffer = await sharp(png).extractChannel('alpha').raw().toBuffer();
  expect(alpha.length).toBe(lamp.width * lamp.height);
  rim = [];
  // Every nontransparent base pixel is between these extrema on its row.
  // Include the far pixel edges, not just the sample at each pixel center.
  for (let y = lamp.base.top; y < lamp.height; y++) {
    const row = alpha.subarray(y * lamp.width, (y + 1) * lamp.width);
    const left = row.findIndex((opacity) => opacity > 0);
    if (left < 0) continue;
    const right = 1 + row.findLastIndex((opacity) => opacity > 0);
    for (const x of [left, right]) rim.push({ x, y }, { x, y: y + 1 });
  }
});

function expectSupported(pose: FurniturePose, corners: Point[], touching: number[]) {
  const scale = pose.width / lamp.width;
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % 4];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    const gaps = [false, true].map((mirrored) =>
      Math.min(
        ...rim.map((pixel) => {
          const imageX = pose.left + pixel.x * scale;
          const x = mirrored ? 2 * pose.contact.x - imageX : imageX;
          const y = pose.top + pixel.y * scale;
          return (dx * (y - a.y) - dy * (x - a.x)) / length;
        }),
      ),
    );
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(-1e-7);
    if (touching.includes(i)) {
      // The two sides of the photographed rim differ by less than one source pixel.
      expect(Math.min(...gaps)).toBeCloseTo(0, 6);
      expect(Math.max(...gaps)).toBeLessThanOrEqual(scale + 1e-6);
    }
  }
}

function between(a: Point, b: Point, t: number) {
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
}

function expectContact(actual: Point, expected: Point) {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.y).toBeCloseTo(expected.y, 6);
}

function checkLampTravel({ surface, corners }: Camera, other: Camera) {
  const initial = surface.at(surface.defaultPosition)!;
  const stops = [
    { x: -1, y: -1 },
    { x: 1, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
  ].map((direction) => surface.nudge!(initial, direction)!.contact);
  for (const [i, a] of corners.entries()) {
    const next = (i + 1) % 4;
    const b = corners[next];
    for (const fraction of [0, 0.15, 0.5, 0.85]) {
      const touching = fraction === 0 ? [i, (i + 3) % 4] : [i];
      const wood = between(a, b, fraction);
      expect(surface.accepts(wood)).toBe(true);
      const drop = surface.atContact(wood)!;
      expectSupported(drop, corners, touching);
      if (fraction === 0) expectContact(drop.contact, stops[i]);

      // A placed lamp can slide the length of the edge and cannot be dragged off it.
      const contact = between(stops[i], stops[next], fraction);
      const outside = { x: contact.x + b.y - a.y, y: contact.y - (b.x - a.x) };
      expect(surface.accepts(outside)).toBe(false);
      expectSupported(surface.atContact(outside)!, corners, [i]);
      const pose = surface.atContact(contact)!;
      expectContact(pose.contact, contact);
      expectSupported(pose, corners, touching);
      const carried = other.surface.at(pose.position)!;
      expectSupported(carried, other.corners, touching);
      expectContact(surface.at(carried.position)!.contact, contact);
    }
  }
}

const layouts = [
  {
    label: '1024 × 768',
    room: { width: 984, height: 660 },
    stage: { left: 16, top: 110, width: 648, height: 550 },
    wide: true,
  },
  {
    label: 'desktop',
    room: { width: 1352, height: 760 },
    stage: { left: 16, top: 108, width: 1016, height: 652 },
    wide: true,
  },
  {
    label: 'mobile',
    room: { width: 360, height: 371 },
    stage: { left: 0, top: 72, width: 360, height: 299 },
    wide: false,
  },
];

it('keeps the same lamp-to-monitor height ratio as Desk View, including at 1024px', () => {
  const monitor = furnitureCatalog.find((item) => item.category === 'monitor')!;
  for (const { room, stage, wide } of layouts) {
    const floor = createRoomFloor(room, wide);
    const frame = deskViewFrame(stage);
    for (const art of Object.values(deskCutouts)) {
      const wall = createWallPlacement(art, room, wide)!;
      for (const t of [0, 0.5, 1]) {
        const desk = { art, geometry: wall.geometry(t) };
        const [roomLamp, roomMonitor] = [lamp, monitor].map((item) => {
          const surface = roomTabletopSurface(item, floor, desk);
          return surface.at(surface.defaultPosition);
        });
        const [frontLamp, frontMonitor] = [lamp, monitor].map((item) => {
          const surface = deskViewSurface(item, floor, desk, frame)!;
          return surface.at(surface.defaultPosition)!;
        });
        expect(frontLamp.width).toBeCloseTo(0.19 * frame.width);
        expect(roomLamp.height / roomMonitor.height).toBeCloseTo(
          frontLamp.height / frontMonitor.height,
          3,
        );
      }
    }
  }
});

for (const { label, room, stage, wide } of layouts) {
  for (const [model, art] of Object.entries(deskCutouts)) {
    it(`supports the lamp rim at every ${model} edge in both views on ${label}`, () => {
      const floor = createRoomFloor(room, wide);
      const geometry = createWallPlacement(art, room, wide)!.geometry(0.5);
      const desk = { art, geometry };
      const inRoom = roomTabletopSurface(lamp, floor, desk);
      const roomView = { surface: inRoom, corners: inRoom.corners };
      const frame = deskViewFrame(stage);
      const front = frontDeskGeometry(art.front, frame, geometry.t);
      const scale = front.width / art.front.width;
      const deskView = {
        surface: deskViewSurface(lamp, floor, desk, frame)!,
        corners: art.front.tabletop.map((p) => ({
          x: front.left + p.x * scale,
          y: front.top + p.y * scale,
        })),
      };
      checkLampTravel(roomView, deskView);
      checkLampTravel(deskView, roomView);
    });
  }
}
