'use client';

import { useStudioConfigurator } from '@/hooks/studio/use-studio-configurator';
import { FloatingCatalogPhoto } from '../catalog/catalog-drag-photo';
import { StudioMenu } from './studio-menu';
import { StudioRoom } from './studio-room';
import { StudioToast } from './studio-toast';
import { StudioTopbar } from '../shell/studio-topbar';

export default function StudioConfigurator() {
  const studio = useStudioConfigurator();

  return (
    <div
      ref={studio.studioRef}
      data-theme={studio.theme}
      className="studio-theme studio-reveal flex min-h-svh flex-col gap-3 bg-studio-page p-3 text-studio-ink transition-colors duration-500 sm:p-4 lg:h-svh lg:overflow-hidden lg:p-5"
    >
      <StudioTopbar
        theme={studio.theme}
        logoHref="/"
        center={
          <>
            <button
              type="button"
              onClick={() => studio.chooseView('room')}
              aria-pressed={studio.view === 'room'}
              className={`h-[38px] rounded-2xl px-[18px] text-[15px] transition-colors ${
                studio.view === 'room'
                  ? 'bg-studio-choice font-semibold text-studio-choice-ink'
                  : 'text-studio-soft hover:text-studio-ink'
              }`}
            >
              Room View
            </button>
            <button
              type="button"
              onClick={() => studio.chooseView('desk')}
              aria-pressed={studio.view === 'desk'}
              className={`h-[38px] rounded-2xl px-[18px] text-[15px] transition-colors md:h-10 md:rounded-[20px] ${
                studio.view === 'desk'
                  ? 'bg-studio-choice font-semibold text-studio-choice-ink'
                  : 'text-studio-soft hover:text-studio-ink'
              }`}
            >
              Desk View
            </button>
          </>
        }
      >
        <StudioMenu
          open={studio.menu.moreOpen}
          onToggle={studio.menu.toggle}
          onClose={studio.menu.close}
          onReset={studio.resetSetup}
        />
      </StudioTopbar>

      <StudioRoom studio={studio} />

      {studio.drag.photo && (
        <FloatingCatalogPhoto
          preview={studio.drag.photo}
          scalePhase={studio.drag.leaving && (studio.drag.leaving.kind === 'photo' ? 'out' : 'in')}
        />
      )}

      {studio.toast.toast ? <StudioToast message={studio.toast.toast} /> : null}
    </div>
  );
}
