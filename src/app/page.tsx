import Image from 'next/image';
import Link from 'next/link';
import { HeroHeadline } from '@/components/home/hero-headline';
import { ArrowRightIcon, ShoppingBagIcon } from '@/components/icons';

export default function HomePage() {
  return (
    <div className="home-page flex min-h-svh flex-col bg-white">
      <main className="flex flex-1">
        <section className="flex min-w-0 flex-1 flex-col px-(--home-gutter) pb-[calc(30*var(--home-unit))]">
          <header className="flex items-center justify-between gap-[calc(24*var(--home-unit))] py-[calc(22*var(--home-unit))] text-[calc(12*var(--home-unit))]/[1.3333]">
            <Link href="/" aria-label="monis home" className="shrink-0">
              <Image
                src="/brand/monis.svg"
                width={100}
                height={36}
                alt="monis"
                className="h-[calc(36*var(--home-unit))] w-auto"
              />
            </Link>

            <nav aria-label="Main" className="flex items-center gap-[calc(18*var(--home-unit))]">
              <a
                href="https://www.monis.rent/"
                target="_blank"
                rel="noopener"
                className="text-home-ink transition-colors hover:text-home-olive"
              >
                Catalog
              </a>
              <a
                href="https://www.monis.rent/delivery-fee"
                target="_blank"
                rel="noopener"
                className="text-home-ink transition-colors hover:text-home-olive"
              >
                Delivery
              </a>
              <a
                href="https://www.monis.rent/mission"
                target="_blank"
                rel="noopener"
                className="text-home-ink transition-colors hover:text-home-olive"
              >
                About
              </a>
            </nav>

            <Link
              href="/studio/cart"
              className="flex items-center gap-[calc(7*var(--home-unit))] rounded-full border border-[#dedede] px-[calc(16*var(--home-unit))] py-[calc(9*var(--home-unit))] text-home-ink transition-colors hover:border-home-ink/35"
            >
              <ShoppingBagIcon className="size-[calc(14*var(--home-unit))]" />
              Cart
            </Link>
          </header>

          <div className="@container flex flex-1 flex-col gap-[calc(18*var(--home-unit))] pt-[calc(30*var(--home-unit))]">
            <p className="text-[calc(12*var(--home-unit))]/[1.3333] text-home-muted">
              Transform your workspace. Be at home.
            </p>

            <HeroHeadline />

            <p className="max-w-[calc(480*var(--home-unit))] text-[calc(15*var(--home-unit))]/[1.55] text-home-body">
              Curate a space that feels unmistakably yours. From daily desk essentials to weekend
              gear, enjoy the best of everything with none of the permanence.
            </p>

            <div className="flex flex-wrap items-center gap-[calc(14*var(--home-unit))] text-[calc(13*var(--home-unit))]">
              <Link
                href="/studio"
                className="group flex items-center gap-[calc(16*var(--home-unit))] rounded-full bg-home-ink py-[calc(7*var(--home-unit))] pr-[calc(7*var(--home-unit))] pl-[calc(22*var(--home-unit))] transition-colors hover:bg-[#232323] focus-visible:ring-2 focus-visible:ring-home-olive focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                <span className="font-medium text-white">Try our Monis Studio™</span>
                <span className="flex size-[calc(30*var(--home-unit))] items-center justify-center rounded-full bg-white">
                  <ArrowRightIcon className="size-[calc(15*var(--home-unit))] text-home-ink transition-transform group-hover:translate-x-px" />
                </span>
              </Link>

              <a
                href="https://www.monis.rent/products"
                target="_blank"
                rel="noopener"
                className="text-home-body transition-colors hover:text-home-ink"
              >
                Browse the legacy catalog
              </a>
            </div>
          </div>

          <div className="flex w-[calc(116*var(--home-unit))] flex-col gap-[calc(6*var(--home-unit))] pt-[64px]">
            <svg
              viewBox="0 0 20.2 20.2"
              fill="none"
              aria-hidden="true"
              className="size-[calc(20.2*var(--home-unit))] text-home-olive"
            >
              <path
                d="M10.1 11.56l8.39 0.2a1.66 1.66 0 0 0 0-3.32l-8.39 0.2z m-1.03-0.43l5.79 6.08a1.66 1.66 0 0 0 2.35-2.35l-6.08-5.79z m-0.43-1.03l-0.2 8.39a1.66 1.66 0 0 0 3.32 0l-0.2-8.39z m0.43-1.03l-6.08 5.79a1.66 1.66 0 0 0 2.35 2.35l5.79-6.08z m1.03-0.43l-8.39-0.2a1.66 1.66 0 0 0 0 3.32l8.39-0.2z m1.03 0.43l-5.79-6.08a1.66 1.66 0 0 0-2.35 2.35l6.08 5.79z m0.43 1.03l0.2-8.39a1.66 1.66 0 0 0-3.32 0l0.2 8.39z m-0.43 1.03l6.08-5.79a1.66 1.66 0 0 0-2.35-2.35l-5.79 6.08z"
                fill="currentColor"
              />
            </svg>
            <p className="text-[calc(9*var(--home-unit))]/[1.45] font-semibold tracking-[0.022em] text-home-ink uppercase">
              Professionalism and attention since 2023
            </p>
          </div>
        </section>

        <div className="relative w-[46.1%] flex-none overflow-hidden">
          <Image
            src="/brand/hero-chair.png"
            alt="A black ergonomic chair beside a standing oak desk in a sunlit room"
            fill
            preload
            sizes="(min-width: 1024px) 46.1vw, 0px"
            className="object-cover object-[44%_center]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[calc(260*var(--home-unit))] bg-[linear-gradient(to_top,#3e2230b8,transparent)]" />
        </div>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-x-[calc(24*var(--home-unit))] gap-y-[calc(8*var(--home-unit))] border-y border-home-line px-(--home-gutter) py-[calc(18*var(--home-unit))] text-[calc(11*var(--home-unit))] tracking-[0.027em] text-home-soft">
        <p>Make renting easier than buying.</p>
        <p>© 2022-2026 monis.rent. All rights reserved.</p>
      </footer>
    </div>
  );
}
