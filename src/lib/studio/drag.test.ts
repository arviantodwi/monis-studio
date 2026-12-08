import { desks } from '@/config/studio/desks';
import { expect, it } from 'vite-plus/test';
import {
  movePreview,
  workspaceEntryPoint,
  type CatalogPhotoPreview,
  type DragSession,
  type PreviewLayers,
  type RoomPlacement,
} from './drag';

const desk = desks[0];
const grab = {
  photo: {} as HTMLElement,
  product: desk,
  width: 100,
  height: 60,
  grip: { x: 10, y: 10 },
};
const session: DragSession = {
  kind: 'desk',
  desk,
  source: 'catalog',
  photo: grab,
  pointerId: 1,
  target: {} as HTMLElement,
  start: { x: 0, y: 0 },
  moved: true,
};
const dropAreas = [{ left: 40, top: -10, right: 200, bottom: 60 }];

function photoAt(x: number, y: number): CatalogPhotoPreview {
  return { kind: 'photo', grab, point: { x, y } };
}

const placement: RoomPlacement = {
  kind: 'desk',
  desk,
  source: 'catalog',
  t: 0.5,
  valid: true,
};

it('freezes the outgoing photo on the first exposed workspace edge', () => {
  expect(workspaceEntryPoint({ x: 0, y: 0 }, { x: 100, y: 50 }, dropAreas)).toEqual({
    x: 40,
    y: 20,
  });
});

it('switches a lifted catalog photo to the room preview and leaves the photo at the entry edge', () => {
  const current = movePreview(null, { active: photoAt(0, 0), point: { x: 0, y: 0 } }, session);
  expect(current.active.kind).toBe('photo');
  expect(current.leaving).toBeUndefined();

  const entered = movePreview(
    current,
    { active: { kind: 'room', placement, liftedId: desk.id }, point: { x: 100, y: 0 }, dropAreas },
    session,
  );
  expect(entered.active).toMatchObject({ kind: 'room', placement });
  expect(entered.leaving).toMatchObject({ kind: 'photo', point: { x: 40, y: 0 } });
});

it('reverses to the photo and keeps the valid room preview leaving', () => {
  const entered: PreviewLayers = {
    active: { kind: 'room', placement, liftedId: desk.id },
    leaving: photoAt(40, 0),
  };
  const reversed = movePreview(
    entered,
    { active: photoAt(90, 10), point: { x: 90, y: 10 } },
    session,
  );
  expect(reversed.active).toMatchObject({ kind: 'photo', point: { x: 90, y: 10 } });
  expect(reversed.leaving).toMatchObject({ kind: 'room', placement });
});

it('drops the photo exit when the room preview is invalid or there is no grabbed photo', () => {
  const current = { active: photoAt(0, 0) };
  const invalid = movePreview(
    current,
    { active: { kind: 'room', placement: null }, point: { x: 100, y: 0 }, dropAreas },
    session,
  );
  expect(invalid).toEqual({ active: { kind: 'room', placement: null } });

  const placedSession: DragSession = { ...session, source: 'placed', photo: undefined };
  const noPhoto = movePreview(
    current,
    { active: { kind: 'room', placement }, point: { x: 100, y: 0 }, dropAreas },
    placedSession,
  );
  expect(noPhoto).toEqual({ active: { kind: 'room', placement } });
});

it('replaces a same-kind preview without starting a new exit', () => {
  const leaving = photoAt(40, 0);
  const current: PreviewLayers = { active: { kind: 'room', placement }, leaving };
  const next: RoomPlacement = { ...placement, t: 0.7 };
  const sample = movePreview(
    current,
    { active: { kind: 'room', placement: next }, point: { x: 80, y: 20 }, dropAreas },
    session,
  );
  expect(sample).toEqual({ active: { kind: 'room', placement: next }, leaving });
});
