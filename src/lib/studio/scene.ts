import { availableDeskCutouts, type AvailableDesk } from '@/config/studio/desks';
import type { DeskGeometry, RoomSize } from '@/config/studio/desk-cutouts';
import { furnitureCatalog, type FurnitureItem } from '@/config/studio/furniture';
import type { StudioView } from '@/config/studio/viewport';
import { availableDesk } from './catalog';
import {
  createRoomFloor,
  createWallPlacement,
  fitStudioPhoto,
  wallSwitchBounds,
  type RoomFloor,
} from './desk-placement';
import { deskViewFrame, deskViewSurface, frontDeskGeometry } from './desk-view-placement';
import type { DragSession, RoomPlacement } from './drag';
import {
  facesAway,
  furnitureSurface,
  type FurniturePose,
  type FurnitureSurface,
  type SupportingDesk,
} from './furniture-placement';
import type { StudioSetup } from './setup';

export type Stage = RoomSize & { left: number; top: number };
export type RoomRect = { left: number; top: number; width: number; height: number };
export type WallSwitch = { left: number; top: number; width: number; height: number };
export type StudioLight = { windowX: number; amberX: number };

export type PlacedFurniturePiece = { item: FurnitureItem; pose: FurniturePose };
export type StudioCameraPiece = PlacedFurniturePiece & {
  flipped: boolean;
  hidden?: boolean;
};
export type StudioCameraDesk = {
  desk: AvailableDesk;
  geometry: DeskGeometry;
  hidden?: boolean;
};
export type StudioCameraDeskPreview = {
  desk: AvailableDesk;
  geometry: DeskGeometry;
  valid: boolean;
  scalePhase?: 'in' | 'out';
};
export type StudioCameraFurniturePreview = {
  item: FurnitureItem;
  pose: FurniturePose;
  valid: boolean;
  flipped: boolean;
  scalePhase?: 'in' | 'out';
};
export type StudioCameraScene = {
  camera: StudioView;
  active: boolean;
  deskView: boolean;
  lights: StudioLight | null;
  pieces: StudioCameraPiece[];
  desk?: StudioCameraDesk;
  deskPreview?: StudioCameraDeskPreview;
  furniturePreview?: StudioCameraFurniturePreview;
};

export type StudioSceneInput = {
  room: RoomSize | null;
  stage: Stage | null;
  wide: boolean;
  view: StudioView;
  setup: StudioSetup;
  drag?: RoomPlacement | null;
  roomPreview?: RoomPlacement | null;
  scalePhase?: 'in' | 'out';
};

export type StudioScene = {
  room: RoomSize | null;
  stage: Stage | null;
  wide: boolean;
  view: StudioView;
  deskView: boolean;
  setup: StudioSetup;
  wallSwitch: WallSwitch | null;
  deskFrame: ReturnType<typeof deskViewFrame> | null;
  frame: ReturnType<typeof deskViewFrame> | null;
  placedDesk: AvailableDesk | undefined;
  placedGeometry: DeskGeometry | undefined;
  floor: RoomFloor | null;
  supportingDesk: SupportingDesk | null;
  previewGeometry: DeskGeometry | undefined;
  visibleSupport: SupportingDesk | null;
  surfaceFor: (
    item: FurnitureItem,
    support?: SupportingDesk | null,
    cameraFrame?: ReturnType<typeof deskViewFrame> | null,
  ) => FurnitureSurface | null;
  cameraFurniture: Record<StudioView, PlacedFurniturePiece[]>;
  visibleFurniture: PlacedFurniturePiece[];
  cameras: Record<StudioView, StudioCameraScene>;
};

export function studioLights(room: RoomSize, deskView: boolean, wide: boolean): StudioLight {
  const photo = fitStudioPhoto(room, deskView, wide);
  // The blue window reflection and amber pool occupy different parts of each photo.
  const windowX = deskView ? 0.08 : 0.36;
  const amberX = deskView ? 0.98 : 0.8;
  return {
    windowX: photo.left + photo.width * windowX,
    amberX: photo.left + photo.width * amberX,
  };
}

export function buildStudioScene({
  room,
  stage,
  wide,
  view,
  setup,
  drag = null,
  roomPreview = drag,
  scalePhase,
}: StudioSceneInput): StudioScene {
  const { desk: placed, furniture } = setup;
  const deskView = view === 'desk';
  const wallSwitch = !deskView && room ? wallSwitchBounds(room, wide) : null;
  const deskFrame = stage ? deskViewFrame(stage) : null;
  const frame = deskView ? deskFrame : null;
  const placedDesk = placed ? availableDesk(placed.id) : undefined;
  const placedWall = placedDesk && room ? createWallPlacement(placedDesk.art, room, wide) : null;
  const placedGeometry = placed && placedWall ? placedWall.geometry(placed.t) : undefined;
  const floor = room ? createRoomFloor(room, wide, availableDeskCutouts) : null;
  const supportingDesk =
    placedDesk && placedGeometry ? { art: placedDesk.art, geometry: placedGeometry } : null;
  const deskDrag = drag?.kind === 'desk' ? drag : null;
  const deskPreview = roomPreview?.kind === 'desk' ? roomPreview : null;
  const previewGeometry =
    deskPreview && room
      ? createWallPlacement(deskPreview.desk.art, room, wide)?.geometry(deskPreview.t)
      : undefined;
  const visibleSupport =
    deskDrag?.valid && previewGeometry
      ? { art: deskDrag.desk.art, geometry: previewGeometry }
      : supportingDesk;

  function surfaceFor(
    item: FurnitureItem,
    support: SupportingDesk | null = supportingDesk,
    cameraFrame: ReturnType<typeof deskViewFrame> | null = frame,
  ) {
    if (!floor) return null;
    return cameraFrame
      ? deskViewSurface(item, floor, support, cameraFrame, furniture.chair)
      : furnitureSurface(item, floor, support);
  }

  function projectFurniture(
    support: SupportingDesk | null,
    cameraFrame: ReturnType<typeof deskViewFrame> | null,
  ) {
    return furnitureCatalog
      .flatMap((item) => {
        const selected = furniture[item.category];
        if (selected?.id !== item.id) return [];
        const pose = surfaceFor(item, support, cameraFrame)?.at(selected);
        return pose ? [{ item, pose }] : [];
      })
      .sort((a, b) => a.pose.contact.y - b.pose.contact.y);
  }

  const cameraFurniture = {
    room: projectFurniture(deskView ? supportingDesk : visibleSupport, null),
    desk: projectFurniture(deskView ? visibleSupport : supportingDesk, deskFrame),
  };
  const visibleFurniture = cameraFurniture[view];

  function cameraScene(camera: StudioView): StudioCameraScene {
    const active = camera === view;
    const front = camera === 'desk';
    const cameraFrame = front ? deskFrame : null;
    const support = active ? visibleSupport : supportingDesk;
    const pieces = cameraFurniture[camera];
    const deskCenterX = support
      ? (cameraFrame?.center ?? support.geometry.left + support.geometry.width / 2)
      : undefined;
    const monitorContactX =
      active &&
      drag?.kind === 'furniture' &&
      drag.item.category === 'monitor' &&
      (drag.valid || drag.source === 'placed')
        ? drag.pose.contact.x
        : pieces.find(({ item }) => item.category === 'monitor')?.pose.contact.x;
    return {
      camera,
      active,
      deskView: front,
      lights: room ? studioLights(room, front, wide) : null,
      pieces: pieces.map(({ item, pose }) => ({
        item,
        pose,
        flipped: facesAway(item.category, pose.contact.x, deskCenterX, monitorContactX),
        hidden:
          active &&
          drag?.kind === 'furniture' &&
          drag.item.category === item.category &&
          (drag.source === 'placed' || drag.valid),
      })),
      desk:
        placedDesk && placedGeometry
          ? {
              desk: placedDesk,
              geometry: cameraFrame
                ? frontDeskGeometry(placedDesk.art.front, cameraFrame, placedGeometry.t)
                : placedGeometry,
              hidden: active && (deskDrag?.source === 'placed' || (front && deskDrag?.valid)),
            }
          : undefined,
      deskPreview:
        active && deskPreview && previewGeometry
          ? {
              desk: deskPreview.desk,
              geometry: cameraFrame
                ? frontDeskGeometry(deskPreview.desk.art.front, cameraFrame, previewGeometry.t)
                : previewGeometry,
              valid: deskPreview.valid,
              scalePhase,
            }
          : undefined,
      furniturePreview:
        active && roomPreview?.kind === 'furniture'
          ? {
              item: roomPreview.item,
              pose: roomPreview.pose,
              valid: roomPreview.valid,
              scalePhase,
              flipped: facesAway(
                roomPreview.item.category,
                roomPreview.pose.contact.x,
                deskCenterX,
                monitorContactX,
              ),
            }
          : undefined,
    };
  }

  return {
    room,
    stage,
    wide,
    view,
    deskView,
    setup,
    wallSwitch,
    deskFrame,
    frame,
    placedDesk,
    placedGeometry,
    floor,
    supportingDesk,
    previewGeometry,
    visibleSupport,
    surfaceFor,
    cameraFurniture,
    visibleFurniture,
    cameras: { room: cameraScene('room'), desk: cameraScene('desk') },
  };
}

export function initialDeskPosition(
  scene: StudioScene,
  desk: AvailableDesk,
  wall: NonNullable<ReturnType<typeof createWallPlacement>>,
) {
  if (scene.placedGeometry) return scene.placedGeometry.t;
  if (!scene.wide || !scene.stage) return 0.5;
  // Keep a newly selected desk clear of the rail without shrinking it or
  // restricting where the user can drag it along the photographed wall.
  const clearRight = scene.stage.left + scene.stage.width;
  return Math.min(0.5, wall.positionAtX(clearRight, desk.art.width));
}

export function computePlacement(
  scene: StudioScene,
  session: DragSession,
  event: { clientX: number; clientY: number },
  rect: RoomRect,
): RoomPlacement | null {
  const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  const { source } = session;
  if (session.kind === 'desk') {
    const wall = createWallPlacement(session.desk.art, rect, scene.wide);
    if (!wall) return null;
    return {
      kind: 'desk',
      desk: session.desk,
      source,
      t: scene.frame
        ? wall.geometry(initialDeskPosition(scene, session.desk, wall)).t
        : wall.positionAtX(point.x, session.grabX),
      valid: true,
    };
  }
  const surface = scene.surfaceFor(session.item);
  if (!surface) return null;
  // A chair parked past the desk can share a visible end stop. A purely
  // vertical drag of that backrest must not rewrite its room position.
  const stationarySeat =
    scene.frame &&
    source === 'placed' &&
    session.item.category === 'chair' &&
    event.clientX === session.start.x &&
    scene.setup.furniture.chair;
  const pose = stationarySeat
    ? surface.at(stationarySeat)
    : surface.atContact({
        x: point.x - session.offset.x,
        y: point.y - session.offset.y,
      });
  return (
    pose && {
      kind: 'furniture',
      item: session.item,
      source,
      pose,
      // The workspace receives the drop; the snapped base must fit its surface.
      valid: source === 'placed' || surface.accepts(pose.contact),
    }
  );
}
