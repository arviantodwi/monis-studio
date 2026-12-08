import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Theme } from '@/config/studio/studio-images';
import { studioLogo } from '@/config/studio/studio-images';
import { PreparedStudioImage } from '../scene/prepared-studio-image';

type LogoProps = { theme: Theme; logoHref: '/' | '/studio' };

function StudioLogo({ theme, logoHref }: LogoProps) {
  return (
    <Link
      href={logoHref}
      aria-label={logoHref === '/' ? 'monis Studio home' : 'monis Studio workspace'}
      className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <PreparedStudioImage
        {...studioLogo(theme)}
        width={151}
        height={33}
        alt="monis Studio"
        loading="eager"
        className="h-[26px] w-auto sm:h-[28px] lg:h-[33px]"
      />
    </Link>
  );
}

export function StudioTopbar({
  theme,
  logoHref,
  center,
  children,
}: LogoProps & { center?: ReactNode; children: ReactNode }) {
  return (
    <header className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[24px] bg-studio-bar py-2.5 pr-3 pl-4 transition-colors duration-500 md:h-14 md:flex-nowrap md:py-0 md:pr-4">
      <div className="flex min-w-0 flex-1 items-center pl-1">
        <StudioLogo theme={theme} logoHref={logoHref} />
      </div>
      {center && (
        <div className="order-last flex w-full items-center justify-center gap-1.5 pb-0.5 md:order-none md:w-auto md:shrink-0 md:pb-0">
          {center}
        </div>
      )}
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2 pl-1">{children}</div>
    </header>
  );
}
