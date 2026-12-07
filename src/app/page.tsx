import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightIcon } from '@/components/icons';

export default function HomePage() {
  return (
    <div className="flex min-h-svh flex-col bg-white">
      <main className="flex flex-1 flex-col lg:flex-row">
        <section className="flex flex-1 flex-col px-6 pb-7 sm:px-10 lg:px-12 lg:pb-[30px]">
          <header className="flex items-center justify-between gap-6 py-5 lg:py-[22px]">
            <Link href="/" aria-label="monis home" className="shrink-0">
              <Image
                src="/brand/monis.svg"
                width={100}
                height={36}
                alt="monis"
                className="h-9 w-auto"
              />
            </Link>

            <nav aria-label="Main" className="hidden items-center gap-[18px] sm:flex">
              <Link
                href="/studio"
                className="text-xs text-home-ink transition-colors hover:text-home-olive"
              >
                Catalog
              </Link>
              <Link
                href="/studio"
                className="text-xs text-home-ink transition-colors hover:text-home-olive"
              >
                Delivery
              </Link>
              <Link
                href="/studio"
                className="text-xs text-home-ink transition-colors hover:text-home-olive"
              >
                About
              </Link>
            </nav>

            <button
              type="button"
              className="flex items-center gap-[7px] rounded-[20px] border border-[#dedede] px-4 py-[9px] text-xs text-home-ink transition-colors hover:border-home-ink/35"
              aria-label="Cart, 0 items"
            >
              Cart
              <span className="font-semibold">0</span>
            </button>
          </header>

          <div className="flex flex-1 flex-col gap-[18px] pt-7 lg:pt-[30px]">
            <p className="text-xs text-home-muted">Transform your workspace. Be at home.</p>

            <h1 className="font-display text-[clamp(46px,6.45vw,78px)] leading-[0.98] font-medium tracking-[-0.04em] text-home-ink">
              <span className="block">Find Your</span>
              <span className="flex flex-wrap items-end gap-x-[0.18em]">
                <span className="font-serif text-[1.03em] leading-none font-normal tracking-[-0.015em] text-home-olive italic">
                  Signature
                </span>
                <span>Chair</span>
              </span>
            </h1>

            <p className="max-w-[480px] text-[15px] leading-[1.55] text-home-body">
              Curate a space that feels unmistakably yours. From daily desk essentials to weekend
              gear, enjoy the best of everything with none of the permanence.
            </p>

            <div className="flex flex-wrap items-center gap-[14px]">
              <Link
                href="/studio"
                className="group flex items-center gap-4 rounded-[26px] bg-home-ink py-[7px] pr-[7px] pl-[22px] transition-colors hover:bg-[#232323] focus-visible:ring-2 focus-visible:ring-home-olive focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <span className="text-[13px] font-medium text-white">Try our Monis Studio™</span>
                <span className="flex size-[30px] items-center justify-center rounded-full bg-white">
                  <ArrowRightIcon className="size-[15px] text-home-ink transition-transform group-hover:translate-x-px" />
                </span>
              </Link>

              <Link
                href="/studio"
                className="text-[13px] text-home-body transition-colors hover:text-home-ink"
              >
                Browse the legacy catalog
              </Link>
            </div>
          </div>

          <div className="mt-12 flex items-end lg:mt-auto">
            <div className="flex w-[116px] flex-col gap-1.5">
              <svg
                viewBox="0 0 20.2 20.2"
                fill="none"
                aria-hidden="true"
                className="size-[20.2px] text-home-olive"
              >
                <path
                  d="M10.1 11.56l8.39 0.2a1.66 1.66 0 0 0 0-3.32l-8.39 0.2z m-1.03-0.43l5.79 6.08a1.66 1.66 0 0 0 2.35-2.35l-6.08-5.79z m-0.43-1.03l-0.2 8.39a1.66 1.66 0 0 0 3.32 0l-0.2-8.39z m0.43-1.03l-6.08 5.79a1.66 1.66 0 0 0 2.35 2.35l5.79-6.08z m1.03-0.43l-8.39-0.2a1.66 1.66 0 0 0 0 3.32l8.39-0.2z m1.03 0.43l-5.79-6.08a1.66 1.66 0 0 0-2.35 2.35l6.08 5.79z m0.43 1.03l0.2-8.39a1.66 1.66 0 0 0-3.32 0l0.2 8.39z m-0.43 1.03l6.08-5.79a1.66 1.66 0 0 0-2.35-2.35l-5.79 6.08z"
                  fill="currentColor"
                />
              </svg>
              <p className="text-[9px] leading-[1.45] font-semibold tracking-[0.2px] text-home-ink uppercase">
                Professionalism and attention since 2023
              </p>
            </div>
          </div>
        </section>

        <div className="relative min-h-[420px] overflow-hidden sm:min-h-[560px] lg:min-h-0 lg:w-[46.1%] lg:flex-none">
          <Image
            src="/brand/hero-chair.png"
            alt="A black ergonomic chair beside a standing oak desk in a sunlit room"
            fill
            preload
            sizes="(max-width: 1024px) 100vw, 46vw"
            className="object-cover object-[44%_center]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[260px] bg-[linear-gradient(to_top,#3e2230b8,transparent)]" />
        </div>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y border-home-line px-6 py-[18px] sm:px-10 lg:px-12">
        <p className="text-[11px] tracking-[0.3px] text-home-soft">
          Make renting easier than buying.
        </p>
        <p className="text-[11px] tracking-[0.3px] text-home-soft">
          © 2022-2026 monis.rent. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
