import type { StudioConfiguratorState } from '@/hooks/studio/use-studio-configurator';
import { CatalogRail } from '../catalog/catalog-rail';
import { StudioCartPreview } from '../cart/studio-cart-preview';
import { StudioCatalog } from '../catalog/studio-catalog';
import { StudioControls } from './studio-controls';
import { StudioScene } from '../scene/studio-scene';

export function StudioRoom({ studio }: { studio: StudioConfiguratorState }) {
  const { scene } = studio;
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden rounded-[24px] bg-studio-main transition-colors duration-500 lg:grid lg:min-h-0 lg:grid-cols-[184px_minmax(0,1fr)_288px] lg:grid-rows-[minmax(0,1fr)_auto] lg:items-stretch lg:gap-x-4 lg:gap-y-2 lg:p-4">
      <h1 className="sr-only">monis Studio workspace configurator</h1>
      <div
        ref={studio.roomRef}
        data-studio-view={studio.view}
        className="absolute inset-x-0 top-0 h-[44svh] min-h-(--studio-room-min-height) overflow-hidden lg:inset-0 lg:h-auto lg:min-h-0"
      >
        <span id="studio-desk-keys" className="sr-only">
          {scene.deskView
            ? 'Use Room View to move the desk along the wall.'
            : 'Drag along the wall or use the left and right arrow keys.'}{' '}
          Press Delete to remove the desk.
        </span>
        <span id="studio-furniture-keys" className="sr-only">
          Drag or use the arrow keys to move. Hold Shift for a larger step. Press Delete to remove.
          {scene.deskView &&
            ' In Desk View the backrest moves left and right; change chair depth in Room View.'}
        </span>
        {(['room', 'desk'] as const).map((camera) => (
          <StudioScene
            key={camera}
            camera={scene.cameras[camera]}
            theme={studio.theme}
            wide={scene.wide}
            wallSwitch={scene.wallSwitch}
            onToggleLighting={studio.toggleLighting}
            onGrabDesk={(event, desk) => studio.drag.beginDrag(event, desk, 'placed')}
            onDeskKeyDown={studio.moveWithKeyboard}
            onRemoveDesk={studio.removePlaced}
            onGrabFurniture={(event, item) => studio.drag.beginFurnitureDrag(event, item, 'placed')}
            onFurnitureKeyDown={studio.moveFurnitureWithKeyboard}
            onRemoveFurniture={studio.removeFurniture}
          />
        ))}
      </div>

      <div className="h-[44svh] min-h-(--studio-room-min-height) shrink-0 lg:hidden" />

      <StudioControls
        controlsRef={studio.controlsRef}
        theme={studio.theme}
        onThemeChange={studio.setThemeMode}
      />

      <CatalogRail railRef={studio.catalogRef}>
        <StudioCatalog
          setup={studio.setup}
          hasDesk={!!scene.supportingDesk}
          open={studio.openCategory}
          liftedId={studio.drag.liftedId}
          onToggle={studio.toggleCategory}
          onSelect={studio.selectProduct}
          onGrab={(event, product) => {
            if ('category' in product) studio.drag.beginFurnitureDrag(event, product, 'catalog');
            else studio.drag.beginDrag(event, product, 'catalog');
          }}
        />
      </CatalogRail>
      <StudioCartPreview />
    </main>
  );
}
