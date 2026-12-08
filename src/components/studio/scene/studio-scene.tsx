import type { KeyboardEvent, PointerEvent } from 'react';
import type { AvailableDesk } from '@/config/studio/desks';
import type { FurnitureItem } from '@/config/studio/furniture';
import { placedDeskImage, type Theme } from '@/config/studio/studio-images';
import type { FurniturePose } from '@/lib/studio/furniture-placement';
import type { StudioCameraScene, WallSwitch } from '@/lib/studio/scene';
import { StudioLightContext } from '@/state/studio/studio-light-context';
import { PlacedDeskPiece } from './placed-desk-piece';
import { PlacedFurniture } from './placed-furniture';
import { StudioBackdrop } from './studio-backdrop';

type StudioSceneProps = {
  camera: StudioCameraScene;
  theme: Theme;
  wide: boolean;
  wallSwitch: WallSwitch | null;
  onToggleLighting: () => void;
  onGrabDesk: (event: PointerEvent<HTMLElement>, desk: AvailableDesk) => void;
  onDeskKeyDown: (event: KeyboardEvent) => void;
  onRemoveDesk: () => void;
  onGrabFurniture: (event: PointerEvent<HTMLElement>, item: FurnitureItem) => void;
  onFurnitureKeyDown: (event: KeyboardEvent, item: FurnitureItem, pose: FurniturePose) => void;
  onRemoveFurniture: (item: FurnitureItem) => void;
};

export function StudioScene({
  camera,
  theme,
  wide,
  wallSwitch,
  onToggleLighting,
  onGrabDesk,
  onDeskKeyDown,
  onRemoveDesk,
  onGrabFurniture,
  onFurnitureKeyDown,
  onRemoveFurniture,
}: StudioSceneProps) {
  const desk = camera.desk;
  const deskPreview = camera.deskPreview;
  const furniturePreview = camera.furniturePreview;
  return (
    <StudioLightContext.Provider value={camera.lights}>
      <div
        data-studio-camera={camera.camera}
        inert={!camera.active}
        aria-hidden={!camera.active || undefined}
        className={`absolute inset-0 isolate ${camera.active ? '' : 'invisible'}`}
      >
        <StudioBackdrop deskView={camera.deskView} theme={theme} wide={wide} />
        {camera.active && wallSwitch && (
          <button
            type="button"
            role="switch"
            aria-label="Night lighting"
            aria-checked={theme === 'night'}
            data-room-control=""
            onClick={onToggleLighting}
            style={wallSwitch}
            className="absolute cursor-pointer rounded-sm bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-studio-ink"
          />
        )}
        {desk && (
          <PlacedDeskPiece
            name={desk.desk.name}
            image={placedDeskImage(desk.desk.art, camera.deskView)}
            geometry={desk.geometry}
            hidden={desk.hidden}
            onGrab={camera.deskView ? undefined : (event) => onGrabDesk(event, desk.desk)}
            onKeyDown={onDeskKeyDown}
            onRemove={onRemoveDesk}
          />
        )}
        {deskPreview && (
          <PlacedDeskPiece
            name={deskPreview.desk.name}
            image={placedDeskImage(deskPreview.desk.art, camera.deskView)}
            geometry={deskPreview.geometry}
            preview={deskPreview.valid ? 'valid' : 'invalid'}
            scalePhase={deskPreview.scalePhase}
          />
        )}
        {camera.pieces.map(({ item, pose, flipped, hidden }) => (
          <PlacedFurniture
            key={item.category}
            item={item}
            pose={pose}
            deskView={camera.deskView}
            flipped={flipped}
            hidden={hidden}
            onGrab={(event, piece) => onGrabFurniture(event, piece)}
            onKeyDown={onFurnitureKeyDown}
            onRemove={onRemoveFurniture}
          />
        ))}
        {furniturePreview && (
          <PlacedFurniture
            item={furniturePreview.item}
            pose={furniturePreview.pose}
            deskView={camera.deskView}
            preview={furniturePreview.valid ? 'valid' : 'invalid'}
            scalePhase={furniturePreview.scalePhase}
            flipped={furniturePreview.flipped}
          />
        )}
      </div>
    </StudioLightContext.Provider>
  );
}
