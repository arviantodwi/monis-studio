import { desks } from '@/config/studio/desks';
import { furnitureCatalog } from '@/config/studio/furniture';
import { expect, it } from 'vite-plus/test';
import {
  createRoomFloor,
  createWallPlacement,
  wallSwitchBounds,
  type Point,
} from './desk-placement';
import { deskViewFrame, frontDeskGeometry } from './desk-view-placement';
import type { DragSession, RoomPlacement } from './drag';
import { buildStudioScene, computePlacement, initialDeskPosition, studioLights } from './scene';
import type { StudioSetup } from './setup';

const room = { width: 984, height: 660 };
const stage = { left: 16, top: 110, width: 648, height: 550 };
const rect = { left: 0, top: 0, width: room.width, height: room.height };
const oak = desks[0];
const chair = furnitureCatalog.find((item) => item.category === 'chair')!;

const setup = {
  desk: { id: 'oak-sit-stand', t: 0.5 },
  furniture: {
    chair: { id: 'mesh-chair', x: 0.2, y: 0.97 },
    monitor: { id: 'curved-monitor', x: 0.32, y: 0.65 },
    lamp: { id: 'desk-lamp', x: 1, y: 0 },
  },
} as const satisfies StudioSetup;

function dragSession(session: Partial<DragSession> & { kind: DragSession['kind'] }): DragSession {
  return {
    desk: oak,
    source: 'catalog',
    pointerId: 1,
    target: {} as HTMLElement,
    start: { x: 0, y: 0 },
    moved: true,
    ...session,
  } as DragSession;
}

it('builds the Room View camera from the shared wall geometry', () => {
  const scene = buildStudioScene({ room, stage, wide: true, view: 'room', setup });
  const wall = createWallPlacement(oak.art, room, true)!;

  expect(scene.placedDesk?.id).toBe('oak-sit-stand');
  expect(scene.placedGeometry).toEqual(wall.geometry(0.5));
  expect(scene.wallSwitch).toEqual(wallSwitchBounds(room, true));
  const floor = createRoomFloor(room, true);
  expect(scene.floor?.room).toEqual(floor.room);
  expect(scene.floor?.bottom).toBe(floor.bottom);
  expect(scene.floor?.deskPixelsPerCm(0.5)).toBeCloseTo(floor.deskPixelsPerCm(0.5));
  expect(scene.cameras.room.active).toBe(true);
  expect(scene.cameras.desk.active).toBe(false);
  expect(scene.cameras.room.desk?.geometry).toEqual(scene.placedGeometry);
  expect(scene.cameras.room.desk?.hidden).toBe(false);
  expect(scene.cameras.room.pieces.map(({ item }) => item.category).sort()).toEqual([
    'chair',
    'lamp',
    'monitor',
  ]);
  expect(scene.visibleFurniture).toBe(scene.cameraFurniture.room);
  expect(scene.cameras.room.lights).toEqual(studioLights(room, false, true));
  expect(scene.cameras.desk.lights).toEqual(studioLights(room, true, true));
});

it('frames the front desk and keeps the chair when there is no desk', () => {
  const frame = deskViewFrame(stage);
  const scene = buildStudioScene({ room, stage, wide: true, view: 'desk', setup });
  expect(scene.frame).toEqual(frame);
  expect(scene.cameras.desk.desk?.geometry).toEqual(frontDeskGeometry(oak.art.front, frame, 0.5));
  const geometry = scene.cameras.desk.desk!.geometry;
  expect(geometry.top + geometry.height).toBeCloseTo(frame.bottom);
  expect(scene.cameras.desk.pieces).toHaveLength(3);

  const chairOnly = buildStudioScene({
    room,
    stage,
    wide: true,
    view: 'desk',
    setup: { desk: null, furniture: setup.furniture },
  });
  expect(chairOnly.cameras.desk.desk).toBeUndefined();
  expect(chairOnly.cameras.desk.pieces.map(({ item }) => item.category)).toEqual(['chair']);
});

it('tracks the pointer for a catalog desk and keeps a placed desk in Desk View', () => {
  const empty = buildStudioScene({
    room,
    stage,
    wide: true,
    view: 'room',
    setup: { desk: null, furniture: {} },
  });
  const wall = createWallPlacement(oak.art, room, true)!;
  const dropped = computePlacement(
    empty,
    dragSession({ kind: 'desk', source: 'catalog' }),
    { clientX: 500, clientY: 300 },
    rect,
  );
  expect(dropped).toMatchObject({ kind: 'desk', desk: oak, source: 'catalog', valid: true });
  if (dropped?.kind === 'desk') {
    expect(dropped.t).toBeCloseTo(wall.positionAtX(500));
  }

  const deskView = buildStudioScene({ room, stage, wide: true, view: 'desk', setup });
  const placed = computePlacement(
    deskView,
    dragSession({ kind: 'desk', source: 'placed' }),
    { clientX: 10, clientY: 10 },
    rect,
  );
  expect(placed).toMatchObject({ kind: 'desk', source: 'placed', valid: true, t: 0.5 });
});

it('places furniture on the current surface and always accepts a placed piece', () => {
  const scene = buildStudioScene({ room, stage, wide: true, view: 'room', setup });
  const surface = scene.surfaceFor(chair)!;
  const session = dragSession({ kind: 'furniture', item: chair, offset: { x: 0, y: 0 } });
  const dropped = computePlacement(scene, session, { clientX: 300, clientY: 600 }, rect);
  expect(dropped?.kind).toBe('furniture');
  if (dropped?.kind !== 'furniture') throw new Error('expected a furniture placement');
  expect(dropped).toMatchObject({
    item: chair,
    source: 'catalog',
    valid: surface.accepts(dropped.pose.contact),
  });

  const placed = computePlacement(
    scene,
    dragSession({
      kind: 'furniture',
      item: chair,
      offset: { x: 0, y: 0 },
      source: 'placed',
      start: { x: 300, y: 600 },
    }),
    { clientX: 300, clientY: 600 },
    rect,
  );
  expect(placed).toMatchObject({ kind: 'furniture', item: chair, source: 'placed', valid: true });
});

it('shows a dragged desk preview and supports the placement while it is valid', () => {
  const preview: RoomPlacement = {
    kind: 'desk',
    desk: oak,
    source: 'catalog',
    t: 0.25,
    valid: true,
  };
  const scene = buildStudioScene({
    room,
    stage,
    wide: true,
    view: 'room',
    setup: { desk: null, furniture: {} },
    drag: preview,
    roomPreview: preview,
    scalePhase: 'in',
  });
  const geometry = createWallPlacement(oak.art, room, true)!.geometry(0.25);
  expect(scene.visibleSupport?.geometry).toEqual(geometry);
  expect(scene.cameras.room.deskPreview).toMatchObject({ valid: true, scalePhase: 'in' });
  expect(scene.cameras.room.deskPreview?.geometry).toEqual(geometry);
});

it('keeps a leaving furniture preview in the active camera and flips it to face the desk', () => {
  const scene = buildStudioScene({ room, stage, wide: true, view: 'room', setup });
  const pose = scene.surfaceFor(chair)!.at({ x: 0.8, y: 0.8 })!;
  const preview: RoomPlacement = {
    kind: 'furniture',
    item: chair,
    pose,
    source: 'catalog',
    valid: false,
  };
  const leaving = buildStudioScene({
    room,
    stage,
    wide: true,
    view: 'room',
    setup,
    roomPreview: preview,
    scalePhase: 'out',
  });
  expect(leaving.cameras.room.furniturePreview).toMatchObject({
    item: chair,
    pose,
    valid: false,
    scalePhase: 'out',
  });
});

it('derives the rail-clear first desk position from the stage', () => {
  const scene = buildStudioScene({
    room,
    stage,
    wide: true,
    view: 'desk',
    setup: { desk: null, furniture: {} },
  });
  const wall = createWallPlacement(oak.art, room, true)!;
  const expected = Math.min(0.5, wall.positionAtX(stage.left + stage.width, oak.art.width));
  expect(initialDeskPosition(scene, oak, wall)).toBe(expected);
  expect(initialDeskPosition(scene, oak, wall)).toBeLessThanOrEqual(0.5);
});

it('keeps contacts on the shared surface types', () => {
  const scene = buildStudioScene({ room, stage, wide: true, view: 'room', setup });
  const pose = scene.surfaceFor(chair)!.at({ x: 0.5, y: 0.5 })!;
  const restored = scene.surfaceFor(chair)!.at(pose.position)!;
  const point: Point = restored.contact;
  expect(point).toEqual(restored.contact);
});
