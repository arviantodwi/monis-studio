# monis-studio web app docs

Entry point for everything documented about this web app. Read this before working on the repo.

<!-- verified against: 2556709 + local Studio camera image fix @ 2026-12-07 -->

## Stack

- **Next.js 16.5.0** (App Router, Turbopack as bundler, `src/` dir, import alias `@/*` -> `src/*`)
- **React 19.3.1** with the **React Compiler** on (`reactCompiler: true` in `next.config.ts`, plugin `babel-plugin-react-compiler`)
- **Tailwind CSS 4.3.5** (v4 CSS-first: single `@import "tailwindcss"` in `src/app/globals.css`, wired through `@tailwindcss/turbopack` in the `turbopack.rules` block of `next.config.ts`; there is no PostCSS config or tailwind config file)
- **jotai 3.1.0** for client state
- **Cache Components** enabled (Next 16 default from CNA): data fetching needs `use cache` / Suspense boundaries per the caching guide

## Layout

Single-package repo (no workspaces), `packageManager: pnpm@12.21.0` in the root `package.json`. pnpm only; npm is not used in this repo.

```
/                      the Next.js app: src/app/ (App Router), public/, next.config.ts, tsconfig.json
├─ vite.config.ts      ONE root config governing format, lint and type-check
├─ docs/               these docs
└─ AGENTS.md           agent rules (includes the next dev agent-rules block)
```

To restore the workspace’s bottom gradient in both Day and Night, remove `hidden` from `.studio-shade` in `src/components/studio/studio-scene.tsx`.

In both views, dragging an empty part of the workspace cannot pick up the Day or Night photo, even during a theme transition. Catalog and placed objects have their own drag handles.

## Supported viewport

The site supports viewport widths of 1024 CSS pixels and up. Below 1024px, the root layout shows a Monis notice, locks scrolling, and removes route content after hydration. Widening the window restores the current route without a reload.

## Home page

[Catalog](https://www.monis.rent/), [Delivery](https://www.monis.rent/delivery-fee), [About](https://www.monis.rent/mission), and [Browse the legacy catalog](https://www.monis.rent/products) open in a new tab. The **Cart** button uses the Studio shopping bag icon and opens `/studio/cart`.

The desktop Home layout keeps 53.9% of the width for copy and 46.1% for the photo. The 48px gutters, typography, and spacing use the 1024px composition as their base and scale with wider viewports. The asterisk above “Professionalism and attention since 2023” keeps at least 64px of clearance below the Studio CTA row, even in short windows.

The headline's product name cycles Chair → Desk → Monitor → Lamp in `src/components/home/hero-headline.tsx` (client component, Web Animations API). "Signature" and "Find Your" stay put. Each swap: the old name lifts out through the mask (300 ms), the new one rises in from below, overshoots its baseline by 0.2em at 300 ms, then squash-and-stretches once (0.93 → 1.07) around the measured "Signature" baseline, settling at 620 ms. The 2.6 s hold starts after that settle.

A hidden "Monitor" measure reserves the widest word's width, so the buttons below stay in place as the word changes. The headline scales to the width of the copy column to keep "Signature" and the product name on the same line. A zero-size probe marks their shared baseline and sets the squash's `--hero-baseline` transform origin. With reduced motion, the headline stays on "Chair". Screen readers get one stable sentence listing all four products.

## Entering the Studio

`/studio` shows **Preparing your studio** until the saved setup is restored, the workspace fonts are ready, and the images for both lighting modes, both views, and the catalog have decoded. The progress bar counts completed resources. The Monis asterisk turns while loading and stays still with reduced motion.

`src/components/studio/studio-images.ts` supplies the same image paths and responsive sizes to the loader and the scene. `studio-preload.ts` uses Next's `getImageProps` to let the browser select each variant, including the different sizes of catalog and placed furniture. A failed image keeps the workspace hidden; **Retry** loads the missing images, while a failed font needs a page reload.

The workspace displays the exact optimized URLs the loader decoded. Switching cameras changes the backdrop, furniture artwork and geometry together, including immediately after a drag. Drag previews use the same prepared images as placed pieces; the lamp shares one image between views.

After a change in viewport width or pixel density, the last complete set stays visible while the loader prepares the new sizes in the background. The whole set updates once it has decoded. If the connection drops, the current artwork stays usable and the loader retries the missing resources on reconnect.

Returning from the cart reuses the last complete set. Leaving stops new requests from being scheduled. The workspace loading boundary is scoped to `src/app/studio/(workspace)/`: opening `/studio/cart` directly or visiting on a screen below 1024px does not start the scene loader.

## Studio controls

Desk, Chair, Monitor and Lighting keep their editorial subtitles when opened or when a product is selected. Each header uses the same 10px chevron and theme colors as the **Items** disclosure. The selected product is highlighted in its category and listed in **Items**.

In Room View, clicking or tapping the light switch on the right wall toggles Day/Night. Its transparent button follows the visible switch plate as the photo crops, shows a pointer on hover, and supports Enter and Space when focused. Furniture and catalog controls in front of it keep their usual interactions.

In either view, drag an available product from its catalog image or label and release anywhere on the exposed workspace. The preview shows the supported position that will be saved: desks snap to the wall, chairs to clear floor, and monitors and lamps to an existing tabletop. Releasing back on the catalog, over a control, or outside the workspace cancels the catalog drag.

## Studio desk placement

In Room View the desk slides along the wall to the horizontal position of the drop. Both lighting modes use the Day guide (`VYVM1`): the rear foot pads follow its red wall axis, and the floor, ottoman and step set the same chair boundaries. Toggling Day/Night changes the artwork and lighting, so item positions, sizes and saved coordinates stay fixed in both views.

The **outer edge of the left rear foot** stops at the guide’s left end. The left front foot and tabletop can extend past it. The **right tabletop edge** stops at the guide’s right end. If a photo crops an endpoint, that contact stops at the visible room edge instead.

`src/components/studio/desk-placement.ts` records the rear pads in source-image pixels and matches their angle to the wall while keeping the legs vertical. Remeasure the pads if a cutout changes. The preview, release, keyboard movement, and restored setup use the same geometry.

Room View uses the 1376 × 768 fills of Pencil nodes `T9rUmM` (Day) and `VgC5a` (Night). The generator copies Day and aligns the original Night photo to Day's doorway, wall/floor seam, step and ottoman. The aligned Night image keeps the original night lighting at the same canvas size; no photo warp runs in the browser.

The 1352 × 760 Day guide still defines desk travel and saved chair coordinates. Scale it by `1376 / 1352`, center the vertical crop (about 2.75 native pixels per edge), then apply the backdrop's bottom-aligned cover fit. `src/components/studio/room-photos.json` holds the guide size, native size and asset paths.

Once a desk is in the room, only the pointer’s horizontal position moves it. The pointer can travel above the wall, across controls, or outside the room; releasing keeps the previewed position. Escape and pointer cancellation restore the previous position, and lifting a second finger does not end the drag.

Selecting another catalog model keeps the current midpoint between the rear feet, clamped only if the replacement would cross a wall stop. Selecting the first desk starts it at the center; dragging a catalog desk into Room View explicitly chooses a position. The studio saves `{ id, t }`, where `t` is that midpoint along the wall; older `x`-based saves are converted and saved depth is ignored.

All desk cutouts and furniture assets are trimmed edge-to-edge: the drawn object touches all four canvas edges, so there is no transparent bleed and `art.width` is the visible desk width. Remeasure the calibration points after replacing an asset.

## Room View furniture

- **Chair:** Choose the mesh (`ctSNn`) or upholstered (`hT0rP`) chair, or drag it into the workspace. Its wheels snap to clear floor with space for the desk and foreground ottoman. Moving the desk into that space displaces the chair to a clear spot; switching chairs keeps the current spot when it fits.
- **Monitor and Lighting:** The curved monitor (`OufRJ`) and desk lamp (`yPgMC`) require a desk. Click a tile for a default spot or drag into the workspace to choose a spot on the tabletop; the whole base stays supported, while the screen and arm can overhang. Moving or replacing the desk carries both items, and removing it also removes them.
- **Lamp at the edge:** Drag the lamp to any side of the tabletop to bring its round base flush with that edge. Dropping at a corner seats the base against both adjoining edges. The visible rim sets the limit in either orientation; dragging farther cannot push the foot onto the wall, apron, or floor.
- **Facing and layering:** The lamp always draws in front of the monitor. The lamp artwork reaches left, so it mirrors (`scaleX(-1)`) when it stands left of the monitor; the chair artwork faces right, so it mirrors when it stands right of the desk’s midpoint. Both previews mirror live during a drag. How far right the chair can rest is limited by the visible floor strip in front of the desk.
- Drag a placed item or use the arrow keys (Shift for larger steps). Escape cancels a drag; Delete or the close button on a placed item removes it. Reset in the studio header’s three-dot menu clears the full setup.

**Scale:** Room View compares the average on-screen width of the available desks with their average catalog width: Oak’s 120–160 cm midpoint and Chalk’s 140 cm both give 140 cm. The chairs use a 72 cm caster span at mid-wall scale and grow up to 18% toward the foreground; the curved monitor uses an 80 cm width at the desk’s wall position. These are visualization dimensions. Short landscape layouts reserve enough space above the tabletop to show the full screen.

The existing desk save can also hold `furniture`, with one `{ id, x, y }` per category. Chair coordinates are relative to the room photo; monitor and lamp coordinates are relative to the usable tabletop. The cutouts live in `public/studio/furniture/`; tabletop corners and the desk’s floor footprint are in `desk-placement.ts`, and the accessory scales and base measurements are in `furniture-placement.ts`.

## Desk View

Desk View looks straight at the same setup. Its camera frames the front of the Oak (`g84GZT`) or Chalk (`cpz6A`) desk below the lighting controls, clear of the catalog. The wall is a perspective-corrected crop of the Day or Night room photo: sunlight, blue reflections and the warm night light are photographic, and neither the floor nor the desk feet are in shot.

- **Desk:** Choose or drop a model into the workspace to keep the current wall position (center for the first desk). Move it along the wall in Room View. Deleting it from either view also removes its monitor and lamp, leaving the chair.
- **Tabletop:** The front monitor (`sxbXR`) and the existing lamp share their Room View save. The monitor maps through the four photographed tabletop corners. For the lamp, `tabletop-plane.ts` matches the four stops of its rounded base and the physical center across both views, so an edge or corner placement stays on the same edge or corner after switching views. The lamp mirrors around its base to face the monitor.
- **Chair:** A selected chair appears in the foreground even when parked across the room or when it is the only item. The back-facing mesh (`RMZWy`) and upholstered (`tMvdt`) cutouts show the upper 55% of the measured backrest (429 of 780 and 416 of 755 source pixels). Their scale comes from the original 72 cm caster span. The chair keeps its side of the desk and mirrors on the right; entering or leaving the view does not change its saved floor spot.
- **Chair travel:** Dragging or nudging the backrest maps the visible left and right stops to the photographed front corners of the Room View desk. The chair keeps its floor depth where it fits; a blocked corner stops at the nearest horizontal position with caster clearance. A chair parked beyond the desk still appears in frame, and switching views alone does not move it.
- **Editing:** Click a catalog tile, drag it into the workspace, or move a placed item with the arrow keys. Shift takes a larger step; Escape cancels a drag. Change chair depth in Room View.

The front artwork and two 763 × 494 wall textures ship in `public/studio/deskview/`. Both walls use the same perspective-corrected crop, taken after the Night photo has been aligned. Run `node scripts/build-deskview-assets.mjs "<folder containing the Pencil image fills>" --backgrounds-only` to rebuild both Room and Desk View backgrounds; omit the flag to also rebuild the front-facing furniture. The app does not need Pencil or the source folder at runtime.

## Rental cart

The desktop studio footer shows the total weekly **Rent cost** and a compact **Items** disclosure for per-item prices. Its chevron points up when collapsed and down when expanded. **Checkout setup** opens `/studio/cart`, which lists every placed item and offers Weekly and Monthly pricing. The month is defined as four weeks. All rates are in USD and include VAT; `desk-catalog.ts` and `furniture-placement.ts` store the weekly prices in cents.

The studio and cart share the existing saved workspace. Removing a cart item also removes it from the workspace; removing a desk with a monitor or lamp asks for confirmation before removing those tabletop items as well. **Edit setup** returns to the studio. The dedicated cart has a checkout review for the chosen items, rental period, and amount; order placement and payments are not connected.

## Tooling (Vite+ / vp)

- One root `vite.config.ts` governs everything; nested lint/fmt configs are disabled in Vite+ mode:
  - **tests**: `vp test run` uses the same `@/` import paths as the app via `resolve.tsconfigPaths`.
  - **lint**: Oxlint with the `nextjs` plugin (rule ids are prefixed `nextjs/`, not `next/`); `options.typeAware` and `options.typeCheck` are both on, so `vp check` also type-checks.
  - **fmt**: Oxfmt with `singleQuote: true` and `sortTailwindcss` pointed at `src/app/globals.css`.
  - No ESLint, no Prettier anywhere in the repo.
- Root scripts: `pnpm dev` / `build` / `start` run Next.js directly (`next dev` / `next build` / `next start`; pointing them at `vp run <name>` would self-reference and be pruned to a silent no-op by Vite Task), `pnpm lint` / `format` / `check` call `vp lint` / `vp fmt` / `vp check`.
- After any change to files the toolchain supports, run `vp check --fix` from the repo root and fix what it reports.
- `vp run build` must run before the first `vp check` in a fresh clone so `.next/types` exists (otherwise type-check reports TS2304 for Next's global `PageProps` / `LayoutProps`).

## Reference docs

- Next.js bundled docs (authoritative for this installed version): `node_modules/next/dist/docs/`
- Upstream docs for the installed version: https://nextjs.org/docs
- Vite+ guides: https://viteplus.dev/guide/
