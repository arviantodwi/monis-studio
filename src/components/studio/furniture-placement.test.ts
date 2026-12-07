import { describe, expect, it } from 'vite-plus/test';
import {
  clamp,
  createRoomFloor,
  createWallPlacement,
  deskCutouts,
  type Point,
  type RoomFloor,
} from './desk-placement';
import {
  furnitureCatalog,
  furnitureSurface,
  restoreFurniture,
  type FurnitureItem,
  type FurniturePose,
  type SupportingDesk,
} from './furniture-placement';

const rooms = [
  { width: 1352, height: 760, wide: true },
  { width: 1410, height: 445, wide: true },
  { width: 366, height: 371, wide: false },
  { width: 320, height: 480, wide: false },
];

function inDeskPixels(point: Point, { art, geometry }: SupportingDesk) {
  const x = ((point.x - geometry.left) * art.width) / geometry.width;
  return { x, y: ((point.y - geometry.top) * art.height) / geometry.height - geometry.shear * x };
}

function expectChairClear(pose: FurniturePose, floor: RoomFloor, desk: SupportingDesk) {
  const backWheels = pose.top + pose.height * 0.85;
  const edge = desk.art.floorFront;
  // Sample across the caster span, including the step and both desk legs.
  for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
    const x = pose.left + pose.width * fraction;
    expect(x).toBeGreaterThanOrEqual(-1e-7);
    expect(x).toBeLessThanOrEqual(floor.room.width + 1e-7);
    expect(floor.containsFloor({ x: clamp(x, 0, floor.room.width), y: backWheels })).toBe(true);
    const foot = inDeskPixels({ x, y: backWheels }, desk);
    if (foot.x < edge[0].x || foot.x > edge[2].x) continue;
    const [a, b] = foot.x < edge[1].x ? [edge[0], edge[1]] : [edge[1], edge[2]];
    const front = a.y + ((foot.x - a.x) / (b.x - a.x)) * (b.y - a.y);
    expect(foot.y).toBeGreaterThan(front);
  }
  expect(pose.contact.y).toBeLessThanOrEqual(floor.bottom + 1e-7);
}

function expectBaseOnTop(
  item: Exclude<FurnitureItem, { category: 'chair' }>,
  pose: FurniturePose,
  desk: SupportingDesk,
) {
  const scale = pose.width / item.width;
  for (const x of [item.base.left, item.base.right]) {
    for (const y of [item.base.top, item.base.bottom]) {
      const foot = inDeskPixels({ x: pose.left + x * scale, y: pose.top + y * scale }, desk);
      for (const [index, a] of desk.art.tabletop.entries()) {
        const b = desk.art.tabletop[(index + 1) % 4];
        const side = (b.x - a.x) * (foot.y - a.y) - (b.y - a.y) * (foot.x - a.x);
        expect(side).toBeGreaterThanOrEqual(-1e-6);
      }
    }
  }
}

for (const theme of ['day', 'night'] as const) {
  for (const item of furnitureCatalog) {
    describe(`${item.name} in the ${theme} room`, () => {
      it('keeps its whole base on its supporting surface at the defaults and drag limits', () => {
        for (const room of rooms) {
          const floor = createRoomFloor(room, theme, room.wide);
          for (const art of Object.values(deskCutouts)) {
            const wall = createWallPlacement(art, room, theme, room.wide)!;
            for (const t of [0, 0.5, 1]) {
              const desk = { art, geometry: wall.geometry(t) };
              const surface = furnitureSurface(item, floor, desk)!;
              const poses = [
                surface.at(surface.defaultPosition),
                ...[-100, room.width * 0.5, room.width + 100].flatMap((x) =>
                  [-100, room.height * 0.85, room.height + 100].map((y) =>
                    surface.atContact({ x, y }),
                  ),
                ),
              ];
              for (const pose of poses) {
                expect(pose).not.toBeNull();
                if (!pose) continue;
                const restored = surface.at(pose.position)!;
                expect(restored.contact.x).toBeCloseTo(pose.contact.x);
                expect(restored.contact.y).toBeCloseTo(pose.contact.y);
                if (item.category === 'chair') expectChairClear(pose, floor, desk);
                else expectBaseOnTop(item, pose, desk);
              }
            }
          }
        }
      });

      it('requires a clear floor or a real tabletop for catalog drops', () => {
        const room = rooms[0];
        const floor = createRoomFloor(room, theme, true);
        const art = deskCutouts.oak;
        const geometry = createWallPlacement(art, room, theme, true)!.geometry(0.5);
        const surface = furnitureSurface(item, floor, { art, geometry })!;
        const initial = surface.at(surface.defaultPosition)!;
        expect(surface.accepts(initial.contact)).toBe(true);
        expect(surface.accepts({ x: 600, y: 120 })).toBe(false);
        expect(surface.accepts({ x: geometry.left, y: geometry.top })).toBe(false);
        if (item.category === 'chair') {
          expect(furnitureSurface(item, floor, null)!.at(initial.position)).not.toBeNull();
          expect(surface.accepts({ x: 240, y: 700 })).toBe(false);
          const nearOttoman = surface.atContact({ x: 240, y: 750 })!;
          if (nearOttoman.left <= 240 && nearOttoman.left + nearOttoman.width >= 240) {
            expect(nearOttoman.contact.y).toBeLessThanOrEqual(656);
          }
          expect(
            surface.accepts({
              x: geometry.left + geometry.width * 0.6,
              y: geometry.top + geometry.height * 0.8,
            }),
          ).toBe(false);
        } else {
          expect(furnitureSurface(item, floor, null)).toBeNull();
          expect(surface.accepts({ x: 680, y: 740 })).toBe(false);
          const picked = surface.at({ x: 0.25, y: 0.8 })!;
          const moved = surface.atContact(picked.contact)!;
          expect(moved.position.x).toBeCloseTo(0.25);
          expect(moved.position.y).toBeCloseTo(0.8);
          const replacement = deskCutouts.chalk;
          const newDesk = {
            art: replacement,
            geometry: createWallPlacement(replacement, room, theme, true)!.geometry(1),
          };
          const otherSurface = furnitureSurface(item, floor, newDesk)!;
          const carried = otherSurface.at(moved.position)!;
          expect(carried.position).toEqual(moved.position);
          expect(carried.contact.x).toBeGreaterThan(picked.contact.x);
          expect(otherSurface.accepts(carried.contact)).toBe(true);
        }
      });
    });
  }
}

it('scales the monitor against the average in-stock desk at its wall position', () => {
  const room = rooms[0];
  const monitor = furnitureCatalog[2];
  for (const stock of [Object.values(deskCutouts), [deskCutouts.oak], [deskCutouts.chalk]]) {
    const floor = createRoomFloor(room, 'day', room.wide, stock);
    const models = stock.map((art) => ({
      art,
      wall: createWallPlacement(art, room, 'day', room.wide)!,
    }));
    for (const { art, wall } of models) {
      for (const requestedT of [0, 0.5, 1]) {
        const geometry = wall.geometry(requestedT);
        const meanWidth =
          models.reduce((sum, model) => sum + model.wall.geometry(geometry.t).width, 0) /
          models.length;
        const surface = furnitureSurface(monitor, floor, { art, geometry })!;
        const pose = surface.at(surface.defaultPosition)!;
        expect(pose.width).toBeCloseTo((meanWidth * 80) / 140, 7);
        expect(pose.height / pose.width).toBeCloseTo(monitor.height / monitor.width);
      }
    }
  }
});

it('keeps both chairs in scale with the desks in shallow and tall rooms, even before adding a desk', () => {
  for (const room of rooms) {
    const floor = createRoomFloor(room, 'day', room.wide);
    const desks = Object.values(deskCutouts).map((art) => ({
      art,
      geometry: createWallPlacement(art, room, 'day', room.wide)!.geometry(0.5),
    }));
    const meanWidth = (desks[0].geometry.width + desks[1].geometry.width) / 2;
    for (const chair of furnitureCatalog.filter((item) => item.category === 'chair')) {
      const empty = furnitureSurface(chair, floor, null)!;
      const front = empty.atContact({ x: room.width / 2, y: floor.bottom })!;
      expect(front.width).toBeCloseTo(((meanWidth * 72) / 140) * 1.18);
      expect(front.height / front.width).toBeCloseTo(chair.height / chair.width);
      for (const desk of desks) {
        const surface = furnitureSurface(chair, floor, desk)!;
        const pose = surface.at(surface.defaultPosition)!;
        expect(pose.width).toBeGreaterThanOrEqual((meanWidth * 72) / 140);
        expect(pose.width).toBeCloseTo(empty.at(pose.position)!.width);
      }
    }
  }
});

it('leaves headroom for the larger monitor at both stops in the shallowest landscape framing', () => {
  const room = { width: 1000, height: 390 };
  for (const theme of ['day', 'night'] as const) {
    const floor = createRoomFloor(room, theme, true);
    for (const art of Object.values(deskCutouts)) {
      const wall = createWallPlacement(art, room, theme, true)!;
      for (const t of [0, 1]) {
        const surface = furnitureSurface(furnitureCatalog[2], floor, {
          art,
          geometry: wall.geometry(t),
        })!;
        for (const x of [0, 0.25, 0.38, 0.5, 0.75, 1]) {
          expect(surface.at({ x, y: 0 })!.top).toBeGreaterThanOrEqual(0);
        }
      }
    }
  }
});

it('restores the chair without a desk and ignores orphaned or malformed accessories', () => {
  const chair = { id: 'upholstered-chair', x: 0.42, y: 0.93 };
  const monitor = { id: 'curved-monitor', x: 0.6, y: 0.12 };
  expect(restoreFurniture({ chair, monitor }, true)).toEqual({ chair, monitor });
  expect(restoreFurniture({ chair, monitor }, false)).toEqual({ chair });
  expect(
    restoreFurniture({ chair, monitor: { ...monitor, y: Infinity }, lamp: monitor }, true),
  ).toEqual({ chair });
  expect(restoreFurniture(undefined, true)).toEqual({});
});
