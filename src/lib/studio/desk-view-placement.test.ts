import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';
import { deskCutouts, type Point } from '@/config/studio/desk-cutouts';
import { furnitureCatalog } from '@/config/studio/furniture';
import { deskViewImage } from '@/config/studio/studio-images';
import { createRoomFloor, createWallPlacement } from './desk-placement';
import { deskViewFrame, deskViewSurface, frontDeskGeometry } from './desk-view-placement';
import {
  baseContactPoints,
  facesAway,
  furnitureSurface,
  roomTabletopSurface,
} from './furniture-placement';
import { restoreSetup, serializeSetup } from './setup';

const layouts = [
  {
    room: { width: 1352, height: 760 },
    stage: { left: 16, top: 110, width: 1016, height: 650 },
    wide: true,
  },
  {
    room: { width: 1410, height: 550 },
    stage: { left: 16, top: 110, width: 1074, height: 440 },
    wide: true,
  },
  {
    // The workspace inside a 1024 × 768 desktop viewport.
    room: { width: 984, height: 660 },
    stage: { left: 16, top: 110, width: 648, height: 550 },
    wide: true,
  },
  {
    room: { width: 366, height: 371 },
    stage: { left: 0, top: 72, width: 366, height: 299 },
    wide: false,
  },
  {
    room: { width: 320, height: 480 },
    stage: { left: 0, top: 108, width: 320, height: 372 },
    wide: false,
  },
];
const chairs = furnitureCatalog.filter((item) => item.category === 'chair');
const accessories = furnitureCatalog.filter((item) => item.category !== 'chair');

function expectPoint(actual: Point, expected: Point) {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.y).toBeCloseTo(expected.y, 6);
}

// The diagonals intersect at the same physical spot in any perspective.
// This expectation does not use the projection code under test.
function diagonalCenter([a, b, c, d]: readonly Point[]): Point {
  const dx = c.x - a.x,
    dy = c.y - a.y,
    ex = d.x - b.x,
    ey = d.y - b.y;
  const t = ((b.x - a.x) * ey - (b.y - a.y) * ex) / (dx * ey - dy * ex);
  return { x: a.x + t * dx, y: a.y + t * dy };
}

describe('Desk View placement', () => {
  it('maps chair drags at each end of the front edge to the nearest clear floor there', () => {
    for (const { room, stage, wide } of layouts.filter((layout) => layout.wide)) {
      const floor = createRoomFloor(room, wide);
      const frame = deskViewFrame(stage);
      for (const art of Object.values(deskCutouts)) {
        const wall = createWallPlacement(art, room, wide)!;
        for (const t of [0, 0.5, 1]) {
          const desk = { art, geometry: wall.geometry(t) };
          for (const chair of chairs) {
            const roomSeat = furnitureSurface(chair, floor, desk)!;
            const start = roomSeat.at(roomSeat.defaultPosition)!;
            const front = deskViewSurface(chair, floor, desk, frame, start.position)!;
            for (const corner of [3, 2]) {
              const targetX =
                desk.geometry.left + (desk.geometry.width * art.tabletop[corner].x) / art.width;
              const x = frame.left + (frame.width * art.front.tabletop[corner].x) / art.front.width;
              const preview = front.atContact({ x, y: frame.bottom - 5 })!;
              const saved = serializeSetup({
                desk: {
                  id: art === deskCutouts.oak ? 'oak-sit-stand' : 'chalk-sit-stand',
                  t: desk.geometry.t,
                },
                furniture: { chair: { id: chair.id, ...preview.position } },
              });
              const restored = roomSeat.at(restoreSetup(saved).furniture.chair!)!;
              expect(restored.left).toBeLessThanOrEqual(desk.geometry.left + desk.geometry.width);
              expect(restored.left + restored.width).toBeGreaterThanOrEqual(desk.geometry.left);
              // At least as close horizontally as either known legal floor position.
              for (const y of [start.contact.y, floor.bottom]) {
                const legal = roomSeat.atContact({ x: targetX, y })!;
                expect(Math.abs(restored.contact.x - targetX)).toBeLessThanOrEqual(
                  Math.abs(legal.contact.x - targetX) + 0.15,
                );
                if (Math.abs(legal.contact.x - targetX) < 1e-6 && y === start.contact.y)
                  expectPoint(restored.contact, legal.contact);
              }
              expectPoint(front.at(restored.position)!.contact, preview.contact);
            }
          }
        }
      }
    }
  });

  it('uses the clear strip beyond the right legs when the floor directly in front is too shallow', () => {
    const { room, stage, wide } = layouts[1];
    const floor = createRoomFloor(room, wide),
      frame = deskViewFrame(stage);
    const art = deskCutouts.oak;
    const desk = { art, geometry: createWallPlacement(art, room, wide)!.geometry(0.5) };
    const chair = furnitureCatalog.find((item) => item.id === 'upholstered-chair')!;
    const seat = furnitureSurface(chair, floor, desk)!;
    // This 1410 × 550 room has a strip of usable caster centers around x=995..1023.
    const clear = seat.atContact({ x: 1005, y: floor.bottom })!;
    expect(clear.contact.x).toBeCloseTo(1005);
    const front = deskViewSurface(chair, floor, desk, frame)!;
    const dragged = front.atContact({ x: frame.left + frame.width, y: frame.bottom })!;
    const result = seat.at(dragged.position)!;
    expect(result.contact.x).toBeGreaterThan(desk.geometry.left + desk.geometry.width / 2);
    expect(result.contact.x).toBeLessThanOrEqual(clear.contact.x);
    expect(result.left).toBeLessThan(desk.geometry.left + desk.geometry.width);
  });

  it('borrows actual tabletop contacts and writes edits back to the same room save', () => {
    for (const { room, stage, wide } of layouts) {
      const floor = createRoomFloor(room, wide),
        frame = deskViewFrame(stage);
      for (const art of Object.values(deskCutouts)) {
        const wall = createWallPlacement(art, room, wide)!;
        for (const t of [0, 0.5, 1]) {
          const desk = { art, geometry: wall.geometry(t) };
          const face = frontDeskGeometry(art.front, frame, desk.geometry.t);
          expect(face.top + face.height).toBeCloseTo(frame.bottom);
          const scale = face.width / art.front.width;
          const corners = art.front.tabletop.map(({ x, y }) => ({
            x: face.left + x * scale,
            y: face.top + y * scale,
          }));
          for (const item of accessories) {
            const inRoom = roomTabletopSurface(item, floor, desk);
            const inFront = deskViewSurface(item, floor, desk, frame)!;
            const saved = inRoom.atContact(diagonalCenter(inRoom.corners)).position;
            const borrowed = inFront.at(saved)!;
            expectPoint(borrowed.contact, diagonalCenter(corners));
            expect(borrowed.position).toEqual(saved);
            expectPoint(inFront.atContact(borrowed.contact)!.position, saved);
            expect(inFront.accepts(borrowed.contact)).toBe(true);
            expect(inFront.accepts({ x: frame.center, y: stage.top })).toBe(false);
            const moved = inFront.nudge!(borrowed, { x: 0.08, y: 0 })!;
            expect(moved.contact.x).toBeGreaterThan(borrowed.contact.x);
            const towardFront = inFront.nudge!(borrowed, { x: 0, y: 0.08 })!;
            expect(towardFront.contact.y).toBeGreaterThan(borrowed.contact.y);
            for (const point of [moved.contact, towardFront.contact, ...corners]) {
              const drop = inFront.atContact(point)!;
              const restored = inRoom.at(drop.position);
              expectPoint(inFront.at(restored.position)!.contact, drop.contact);
              expect(inRoom.accepts(restored.contact)).toBe(true);
              expect(drop.top).toBeGreaterThanOrEqual(stage.top);
              const base =
                item.category === 'lamp'
                  ? item.base
                  : { left: 286, right: 510, top: 488, bottom: 509 };
              const factor = drop.width / (item.category === 'lamp' ? item.width : 796);
              for (const { x, y } of baseContactPoints(base)) {
                const foot = { x: drop.left + x * factor, y: drop.top + y * factor };
                for (const [i, a] of corners.entries()) {
                  const b = corners[(i + 1) % 4];
                  expect(
                    (b.x - a.x) * (foot.y - a.y) - (b.y - a.y) * (foot.x - a.x),
                  ).toBeGreaterThanOrEqual(-1e-6);
                }
              }
            }
          }
        }
      }
    }
  });

  it('keeps the raised backrest in frame at both room extremes without disturbing the floor position', () => {
    for (const item of chairs) {
      const png = readFileSync(new URL(`../../../public${deskViewImage(item)}`, import.meta.url));
      const nativeWidth = png.readUInt32BE(16),
        nativeHeight = png.readUInt32BE(20);
      const mesh = item.id === 'mesh-chair';
      const backHeight = mesh ? 780 : 755;
      const sides = new Set<boolean>();
      for (const { room, stage, wide } of layouts) {
        const floor = createRoomFloor(room, wide),
          frame = deskViewFrame(stage);
        for (const t of [0, 1]) {
          const art = deskCutouts.oak,
            geometry = createWallPlacement(art, room, wide)!.geometry(t);
          const desk = { art, geometry },
            roomSeat = furnitureSurface(item, floor, desk)!;
          for (const x of [0, 1]) {
            const valid = roomSeat.at({ x, y: 0.99 })!;
            const saved = Object.freeze({ ...valid.position });
            const front = deskViewSurface(item, floor, desk, frame, saved)!;
            const back = front.at(saved)!;
            const right = valid.contact.x > geometry.left + geometry.width / 2;
            sides.add(right);
            expect(facesAway('chair', back.contact.x, frame.center)).toBe(right);
            expectPoint(back.position, saved);
            expectPoint(roomSeat.at(saved)!.contact, valid.contact);
            expect(back.left).toBeGreaterThanOrEqual(stage.left - 1e-6);
            expect(back.left + back.width).toBeLessThanOrEqual(stage.left + stage.width + 1e-6);
            expect(back.top).toBeGreaterThanOrEqual(stage.top);
            expect(back.top + back.height).toBeCloseTo(frame.bottom);
            const scale = (frame.width * (72 / 140)) / (mesh ? 710 : 836);
            expect(back.width).toBeCloseTo(nativeWidth * scale);
            expect(back.height).toBeCloseTo(nativeHeight * scale);
            expect(back.height / (backHeight * scale)).toBeCloseTo(0.55, 2);
            const edited = front.atContact({ x: frame.center, y: frame.bottom - 10 })!;
            expectPoint(roomSeat.at(edited.position)!.position, edited.position);
            expectPoint(front.at(edited.position)!.contact, edited.contact);
          }
        }
      }
      expect(sides.size).toBe(2);
    }
  });
});

it('allows a chair-only setup and keeps tabletop items dependent on a desk', () => {
  const { room, stage, wide } = layouts[0];
  const floor = createRoomFloor(room, wide),
    frame = deskViewFrame(stage);
  for (const item of accessories) expect(deskViewSurface(item, floor, null, frame)).toBeNull();
  const chair = deskViewSurface(chairs[0], floor, null, frame)!;
  expect(chair.at(chair.defaultPosition)!.height).toBeGreaterThan(0);
  expect(facesAway('lamp', 10, undefined, 20)).toBe(true);
  expect(facesAway('lamp', 30, undefined, 20)).toBe(false);
});
