# Architecture and layout

Stack, repo shape, source layers, and the supported viewport. Start with [index.md](index.md) for the docs map.

<!-- verified against: 5b7c6d1 @ 2026-12-08 -->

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

## Related docs

- [home.md](home.md): the Home page and hero.
- [tooling.md](tooling.md): commands and repo tooling.
- [testing.md](testing.md): unit tests and the architecture guard.
