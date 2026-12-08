# monis-studio web app docs

Entry point for everything documented about this web app. Read this before working on the repo.

<!-- verified against: 14693ec @ 2026-12-08 -->

## Stack

- **Next.js 16.5.0** (App Router, Turbopack as bundler, `src/` dir, import alias `@/*` -> `src/*`)
- **React 19.3.1** with the **React Compiler** on (`reactCompiler: true` in `next.config.ts`, plugin `babel-plugin-react-compiler`)
- **Tailwind CSS 4.3.5** (v4 CSS-first: single `@import "tailwindcss"` in `src/app/globals.css`, wired through `@tailwindcss/turbopack` in the `turbopack.rules` block of `next.config.ts`; there is no PostCSS config or tailwind config file)
- **jotai 3.1.0** for Studio state: atoms in `src/state/studio/atoms.ts`, saved setup through the custom storage adapter in `src/state/studio/setup-storage.ts`
- **Cache Components** enabled (Next 16 default from CNA): data fetching needs `use cache` / Suspense boundaries per the caching guide

## Layout

Single-package repo (no workspaces), `packageManager: pnpm@12.21.0` in the root `package.json`. pnpm only; npm is not used in this repo.

```
/                      the Next.js app: src/app/ (App Router), public/, next.config.ts, tsconfig.json
├─ vite.config.ts      ONE root config governing format, lint and type-check
├─ docs/               these docs
└─ AGENTS.md           agent rules (includes the next dev agent-rules block)
```

To restore the workspace’s bottom gradient in both Day and Night, remove `hidden` from `.studio-shade` in `src/components/studio/scene/studio-backdrop.tsx`.

In both views, dragging an empty part of the workspace cannot pick up the Day or Night photo, even during a theme transition. Catalog and placed objects have their own drag handles.

## Source architecture

Components are presentational and live under `src/components`, grouped by Studio feature (`cart`, `catalog`, `configurator`, `scene`, `shell`); only `.tsx` files and component tests belong there. Hooks in `src/hooks` own state, effects and event orchestration, `src/lib/studio` holds React-free business logic, `src/state/studio` holds Jotai atoms, storage and React contexts, and `src/config` holds static data and constants.

Imports flow downward only: `app -> components -> hooks -> state/lib -> config`. `src/lib/architecture.test.ts` enforces the component file rule and the import direction.

## Supported viewport

The site supports viewport widths of 1024 CSS pixels and up. Below 1024px, the root layout shows a Monis notice, locks scrolling, and removes route content after hydration. Widening the window restores the current route without a reload.

## Home page

[Catalog](https://www.monis.rent/), [Delivery](https://www.monis.rent/delivery-fee), [About](https://www.monis.rent/mission), and [Browse the legacy catalog](https://www.monis.rent/products) open in a new tab. The **Cart** button uses the Studio shopping bag icon and opens `/studio/cart`.

The desktop Home layout keeps 53.9% of the width for copy and 46.1% for the photo. The 48px gutters, typography, and spacing use the 1024px composition as their base and scale with wider viewports. The asterisk above “Professionalism and attention since 2023” keeps at least 64px of clearance below the Studio CTA row, even in short windows.

The headline's product name cycles Chair → Desk → Monitor → Lamp in `src/components/home/hero-headline.tsx`, driven by `src/hooks/home/use-hero-headline.ts` with timing in `src/config/home/hero.ts` (client component, Web Animations API). "Signature" and "Find Your" stay put. Each swap: the old name lifts out through the mask (300 ms), the new one rises in from below, overshoots its baseline by 0.2em at 300 ms, then squash-and-stretches once (0.93 → 1.07) around the measured "Signature" baseline, settling at 620 ms. The 2.6 s hold starts after that settle.

A hidden "Monitor" measure reserves the widest word's width, so the buttons below stay in place as the word changes. The headline scales to the width of the copy column to keep "Signature" and the product name on the same line. A zero-size probe marks their shared baseline and sets the squash's `--hero-baseline` transform origin. With reduced motion, the headline stays on "Chair". Screen readers get one stable sentence listing all four products.

## Entering the Studio

`/studio` shows **Preparing your studio** until the saved setup is restored, the workspace fonts are ready, and the images for both lighting modes, both views, and the catalog have decoded. The progress bar counts completed resources. The Monis asterisk turns while loading and stays still with reduced motion.

`src/config/studio/studio-images.ts` supplies the same image paths and responsive sizes to the loader and the scene. `src/lib/studio/preload.ts` uses Next's `getImageProps` to let the browser select each variant, including the different sizes of catalog and placed furniture. A failed image keeps the workspace hidden; **Retry** loads the missing images, while a failed font needs a page reload.

Room View and Desk View keep their backdrops, original cutouts and shaded furniture mounted together. Switching cameras reveals the prepared scene, including immediately after a drag; the hidden camera cannot receive clicks or keyboard focus. Drag previews use the same decoded sources as placed pieces, and both cameras share the lamp's original image.

After a viewport resize or pixel-density change, the last complete set stays visible while the loader prepares the new sizes in the background. The whole set updates once the selected URLs have decoded; unchanged URLs retain their decoded images. If the connection drops, the current artwork stays usable and the loader retries the missing resources on reconnect.

Returning from the cart reuses the last complete set. Leaving stops new requests from being scheduled. The workspace loading boundary is scoped to `src/app/studio/(workspace)/`: opening `/studio/cart` directly or visiting on a screen below 1024px does not start the scene loader.

## Studio state

The Studio layout owns one Jotai store per visit. `src/components/studio/shell/studio-setup-provider.tsx` creates the `Provider`; `src/hooks/studio/use-studio-hydration.ts` restores `monis-studio-placed-desk` with `restoreSetup` before it marks `hydratedAtom`, and `src/hooks/studio/use-studio-route-theme.ts` opens a new workspace in Day at `/studio` while leaving the delivery page in its current theme.

`src/state/studio/atoms.ts` holds the setup, hydration flag, Day/Night theme, camera view and workspace key. `cartItemsAtom` and `weeklyTotalAtom` derive the cart from the setup. `resetStudioAtom` clears the setup to Room View in Day; `startNewWorkspaceAtom` also clears the setup and view but increments the workspace key and keeps the theme, so the delivery confirmation stays in Night. `studioSetupStorage` in `src/state/studio/setup-storage.ts` serializes with `serializeSetup`, removes the key for an empty setup, normalizes legacy saves, and listens for storage events from other tabs. Workspace and cart read the same atoms, so checkout clears the saved workspace once and the next `/studio` visit starts empty in Room View.

## Studio controls

The workspace and cart share the rounded topbar and Day/Night logo. In the workspace, **Room View** and **Desk View** sit in the center; the three-dot menu on the right contains only **Reset setup**. In the cart, including the delivery confirmation, the only action beside the logo is **Back to studio →** on the right.

The **West Studio** label, Day/Night control, catalog cards and **Rent cost** card share a 1px inset border. In Night it uses white at 12% opacity.

Desk, Chair, Monitor and Lighting share the same photo hover treatment, selected outline and weekly price styling. Each category icon stays at its header’s top-left inset when the accordion opens or its subtitle wraps. All four icons match the title color: near-black in Day and white in Night.

Collapsed headers contain only their title and normal subtitle. In an open category, hovering or keyboard-focusing an available tile changes its subtitle to “Click or drag item to place it on the room” without moving the tiles. Before a desk is placed, “Place desk on the room first to use these items” appears only while hovering a Monitor or Lighting product tile. The header, chevron and gaps keep the normal subtitle.

Each header uses the same 10px chevron as the **Items** disclosure, which lists the selected products.

In Room View, clicking or tapping the light switch on the right wall toggles Day/Night. Its transparent button follows the visible switch plate as the photo crops, shows a pointer on hover, and supports Enter and Space when focused. Furniture and catalog controls in front of it keep their usual interactions.

At night, placed pieces and object previews pick up cool window light on the left and amber light on the right. Each camera retains the finished Night artwork, including the monitor's lighter tint. A change to the projected light, orientation or model updates the canvas before paint.

The workspace controls one fade between the original and Night artwork. A replacement desk, chair or drag preview picks up the current lighting immediately, even mid-fade. In full Night the daylight cutout is invisible; catalog photos keep their daylight appearance.

In either view, click an available product or drag it from its image or label. The white product photo follows the pointer inside the rail, between sections, and in the gutters above and to the right of the rail. It leaves an unlabeled, striped slot with a dashed border.

Only exposed workspace to the left of the rail or directly below it reveals the object preview. The card shrinks around its grip at the crossed edge while the current view’s cutout grows over 90 ms. Desks grow from their center on the wall; chairs, monitors and lamps grow from their contact point on the floor or tabletop. Crossing back reverses the scales, even partway through a transition. With reduced motion, the previews switch immediately.

Releasing on the exposed workspace saves the previewed placement. Releasing in the rail, its gutters, over the cart or controls, or outside the room returns the photo to its slot without changing the setup. The floating card disappears and the original photo zooms from zero to full size over 160 ms, even after scrolling. Reduced motion, Escape and pointer cancellation restore the photo immediately.

## Studio desk placement

In Room View the desk slides along the wall to the horizontal position of the drop. Both themes use the wall/floor seam measured in the 2752 × 1536 room photos: the rear pads track the axis from `(1009, 1172)` to `(2194, 1353)`. The door sill, raised step and ottoman silhouette bound the chair’s floor plane. Toggling Day/Night keeps item positions, sizes and saved coordinates fixed in both views.

The **outer edge of the left rear foot** stops at the guide’s left end. The left front foot and tabletop can extend past it. The **right tabletop edge** stops at the guide’s right end. If a photo crops an endpoint, that contact stops at the visible room edge instead.

`src/lib/studio/desk-placement.ts` records the rear pads in source-image pixels and matches their angle to the wall while keeping the legs vertical. Remeasure the pads if a cutout changes. The preview, release, keyboard movement, and restored setup use the same geometry.

Room View and its loader both use `public/studio/room-day.webp` and `public/studio/room-night-aligned.webp`. The blue and amber lighting is part of the Night photograph. The floor outline and the switch hitbox are projected directly from native pixels through the backdrop's bottom-aligned cover fit.

Saved chair coordinates still use the 1352 × 760 Day guide. Its width matches the new photos at `2752 / 1352` scale, with about 5.5 native pixels cropped from each vertical end. `src/config/studio/room-photos.json` holds the guide size, photo sizes, switch bounds and asset paths.

Once a desk is in the room, only the pointer’s horizontal position moves it. The pointer can travel above the wall, across controls, or outside the room; releasing keeps the previewed position. Escape and pointer cancellation restore the previous position, and lifting a second finger does not end the drag.

Selecting another catalog model keeps the current midpoint between the rear feet, clamped only if the replacement would cross a wall stop. The first desk starts at the center, or just far enough left to clear the catalog. Dragging a catalog desk into Room View explicitly chooses its position. The studio saves `{ id, t }`, where `t` is that midpoint along the wall; older `x`-based saves are converted and saved depth is ignored.

The 11 placed cutouts keep their calibrated canvas sizes in both views. Their antialiased edges are free of the white product-photo background, including the lamp cable loop, chair caster gaps and front monitor's cable opening. The lamp's placement profile follows its cleaned base rim.

When retouching these PNGs in place, bump `cutoutSearch` in `src/config/studio/cutout-source.mjs` so Next’s image optimizer serves fresh variants to returning visitors. Remeasure contact points if the silhouette changes.

## Room View furniture

- **Chair:** Choose the mesh (`ctSNn`) or upholstered (`hT0rP`) chair, or drag it into the workspace. Its wheels snap to clear floor with space for the desk and foreground ottoman. Moving the desk into that space displaces the chair to a clear spot; switching chairs keeps the current spot when it fits.
- **Monitor and Lighting:** The curved monitor (`OufRJ`) and desk lamp (`yPgMC`) require a desk. Click a tile for a default spot or drag into the workspace to choose a spot on the tabletop; the whole base stays supported, while the screen and arm can overhang. Moving or replacing the desk carries both items, and removing it also removes them.
- **Lamp at the edge:** Drag the lamp to any side of the tabletop to bring its round base flush with that edge. Dropping at a corner seats the base against both adjoining edges. The visible rim sets the limit in either orientation; dragging farther cannot push the foot onto the wall, apron, or floor.
- **Facing and layering:** The lamp always draws in front of the monitor. The lamp artwork reaches left, so it mirrors (`scaleX(-1)`) when it stands left of the monitor; the chair artwork faces right, so it mirrors when it stands right of the desk’s midpoint. Both previews mirror live during a drag. How far right the chair can rest is limited by the visible floor strip in front of the desk.
- Drag a placed item or use the arrow keys (Shift for larger steps). Escape cancels a drag; Delete or the close button on a placed item removes it. Reset in the studio header’s three-dot menu clears the full setup.

**Scale:** On supported desktops, Room View sizes the desks against the full cover-fitted photograph before cropping. At 1024 × 768 a centered desk is about 367 px wide on the 1,183 px photo, the same proportion as on a wider screen. Very shallow crops cap the scale to keep the feet and the full monitor visible.

Oak’s 120–160 cm midpoint and Chalk’s 140 cm both give a 140 cm reference width. Chairs use a 72 cm caster span at mid-wall scale and grow up to 18% toward the foreground.

The monitor and lamp use the scale at the desk's wall position, with calibrated widths of 80 cm and 33.4 cm respectively. The lamp stands about three-quarters as tall as the monitor in both cameras, including at 1024 × 768. These are visualization dimensions.

The existing desk save can also hold `furniture`, with one `{ id, x, y }` per category. Chair coordinates are relative to the room photo; monitor and lamp coordinates are relative to the usable tabletop. The cutouts live in `public/studio/furniture/`; tabletop corners and the desk’s floor footprint are in `src/lib/studio/desk-placement.ts`, and the accessory scales and base measurements are in `src/config/studio/furniture.ts` and `src/lib/studio/furniture-placement.ts`.

## Desk View

Desk View looks straight at the same setup. Its camera frames the front of the Oak (`g84GZT`) or Chalk (`cpz6A`) desk below the lighting controls, clear of the catalog. The wall is a perspective-corrected crop of the Day or Night room photo: sunlight, blue reflections and the warm night light are photographic, and neither the floor nor the desk feet are in shot.

- **Desk:** Choose or drop a model into the workspace to keep the current wall position, or use the rail-clear default for the first desk. Move it along the wall in Room View. Deleting it from either view also removes its monitor and lamp, leaving the chair.
- **Tabletop:** The front monitor (`sxbXR`) and the existing lamp share their Room View save. The monitor maps through the four photographed tabletop corners. For the lamp, `src/lib/studio/tabletop-plane.ts` matches the four stops of its rounded base and the physical center across both views, so an edge or corner placement stays on the same edge or corner after switching views. The lamp mirrors around its base to face the monitor.
- **Chair:** A selected chair appears in the foreground even when parked across the room or when it is the only item. The back-facing mesh (`RMZWy`) and upholstered (`tMvdt`) cutouts show the upper 55% of the measured backrest (429 of 780 and 416 of 755 source pixels). Their scale comes from the original 72 cm caster span. The chair keeps its side of the desk and mirrors on the right; entering or leaving the view does not change its saved floor spot.
- **Chair travel:** Dragging or nudging the backrest maps the visible left and right stops to the photographed front corners of the Room View desk. The chair keeps its floor depth where it fits; a blocked corner stops at the nearest horizontal position with caster clearance. A chair parked beyond the desk still appears in frame, and switching views alone does not move it.
- **Editing:** Click a catalog tile, drag it into the workspace, or move a placed item with the arrow keys. Shift takes a larger step; Escape cancels a drag. Change chair depth in Room View.

The retouched front artwork and both 1526 × 988 wall textures ship in `public/studio/deskview/`. The walls retain the same perspective crop, so the front tabletop and its supported items keep their framing. To recreate the backgrounds from the older 1376 × 768 Pencil fills, run `node scripts/build-deskview-assets.mjs "<folder containing the Pencil image fills>" --backgrounds-only`; this replaces the four high-resolution WebPs with detail from those older sources. The script preserves the cleaned PNGs by default. Use `--raw-furniture` only to deliberately replace them with unretouched Pencil artwork.

## Rental cart

The **Rent cost** card stays 16px inside the bottom-right of the workspace. Expanding **Items** reveals per-item prices above the total and checkout button, which keep their positions. Only the catalog above the card scrolls. Each edge fades in or out over 180 ms as content passes it; with reduced motion, the mask updates immediately. The Items chevron points up when collapsed and down when expanded.

**Checkout setup** opens `/studio/cart`, which lists every placed item and offers Weekly and Monthly pricing. The month is defined as four weeks. All rates are in USD and include VAT; `src/config/studio/desks.ts` and `src/config/studio/furniture.ts` store the weekly prices in cents.

The studio and cart share the existing saved workspace. Removing a cart item also removes it from the workspace; removing a desk with a monitor or lamp asks for confirmation before removing those tabletop items as well. **Edit setup** returns to the studio.

**Confirm and pay** clears the workspace, cart and saved placements, restores Room View, and closes open workspace controls. **Your delivery is on the way** shows the selected rental period in the checkout’s Day/Night theme. A truck drives along a dashed road and stays still with reduced motion.

**Design new workspace**, **Back to studio →**, the logo and browser navigation back to `/studio` all open the empty workspace in Day. Adding items there and reopening **Checkout setup** shows the new items and their rental total, even when the cart route is cached. Visiting the cart without confirming preserves the existing workspace and lighting.

Checkout is a preview; it does not collect a payment or dispatch a shipment.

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
