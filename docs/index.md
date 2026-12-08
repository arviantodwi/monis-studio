# monis-studio web app docs

Monis Studio is a Next.js configurator for renting a workspace setup. You place a desk, chair, monitor, and lamp in a room, switch between Room View and Desk View, change the Day/Night lighting, and send the setup to a rental cart.

<!-- verified against: be386d0 @ 2026-12-08 -->

## Start here

This page is the map, not the manual. Open the one topic file for the area you are about to change, and read it before you edit code. New here? Read [architecture.md](architecture.md) first, then the Studio guide that matches your task.

## Docs map

| Doc                                        | Covers                                                        |
| ------------------------------------------ | ------------------------------------------------------------- |
| [architecture.md](architecture.md)         | Stack, repo layout, source architecture, supported viewport   |
| [home.md](home.md)                         | Home page, hero headline, links, desktop composition          |
| [studio/entry.md](studio/entry.md)         | Studio loader, image preloading, camera switching, retries    |
| [studio/state.md](studio/state.md)         | Jotai store, saved setup, cart atoms, reset and new workspace |
| [studio/controls.md](studio/controls.md)   | Topbar, catalog, drag previews, Day/Night lighting            |
| [studio/room-view.md](studio/room-view.md) | Desk placement math, Room View furniture, scale               |
| [studio/desk-view.md](studio/desk-view.md) | Desk View camera, tabletop items, chair travel, artwork       |
| [studio/cart.md](studio/cart.md)           | Rent cost card, checkout, removal, delivery confirmation      |
| [tooling.md](tooling.md)                   | Vite+, pnpm, root scripts, format/lint/type-check             |
| [testing.md](testing.md)                   | Vitest and Playwright suites, commands, and coverage          |
| [reference.md](reference.md)               | Upstream Next.js and Vite+ documentation                      |

## Stack at a glance

Next.js 16.5.0 with the App Router and Turbopack, React 19.3.1 with the React Compiler, Tailwind CSS 4.3.5, Jotai 3.1.0, and TypeScript 5. The repo is a single pnpm package managed by Vite+, and `vp` handles format, lint, type-check, and tests. See [architecture.md](architecture.md) for details.

## Checks

```bash
vp test run
pnpm test:e2e
vp check --fix
pnpm build
```

The first Playwright run needs `pnpm exec playwright install --with-deps chromium`.

The first `vp check` in a fresh clone needs `.next/types`; run `pnpm build` first if the type check reports missing Next.js globals.

## How these docs grow

These docs use progressive disclosure: this index stays a short map, and each topic file holds one concern in depth. Add detail to the matching topic or a new topic file, link it from the map above, and do not duplicate it across docs.
