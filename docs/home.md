# Home page

The Home page is the marketing entry point and the way into the Studio. Read [architecture.md](architecture.md) for the stack.

<!-- verified against: 4cd3d5d @ 2026-12-08 -->

[Catalog](https://www.monis.rent/), [Delivery](https://www.monis.rent/delivery-fee), [About](https://www.monis.rent/mission), and [Browse the legacy catalog](https://www.monis.rent/products) open in a new tab. The **Cart** button uses the Studio shopping bag icon and opens `/studio/cart`.

The desktop Home layout keeps 53.9% of the width for copy and 46.1% for the photo. The 48px gutters, typography, and spacing use the 1024px composition as their base and scale with wider viewports, but stop growing once the 640px design height is the tighter constraint, so the page fits one screen. The asterisk above “Professionalism and attention since 2023” keeps at least 64px of clearance below the Studio CTA row, even in short windows.

The headline's product name cycles Chair → Desk → Monitor → Lamp in `src/components/home/hero-headline.tsx`, driven by `src/hooks/home/use-hero-headline.ts` with timing in `src/config/home/hero.ts` (client component, Web Animations API). "Signature" and "Find Your" stay put. Each swap: the old name lifts out through the mask (300 ms), the new one rises in from below, overshoots its baseline by 0.2em at 300 ms, then squash-and-stretches once (0.93 → 1.07) around the measured "Signature" baseline, settling at 620 ms. The 2.6 s hold starts after that settle.

A hidden "Monitor" measure reserves the widest word's width, so the buttons below stay in place as the word changes. The headline scales to the width of the copy column, capped by the same height limit, to keep "Signature" and the product name on the same line. A zero-size probe marks their shared baseline and sets the squash's `--hero-baseline` transform origin. With reduced motion, the headline stays on "Chair". Screen readers get one stable sentence listing all four products.

## Related docs

- [index.md](index.md): the docs map and checks.
- [architecture.md](architecture.md): stack and source layout.
- [testing.md](testing.md): unit tests and commands.
