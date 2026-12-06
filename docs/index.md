# monis-studio web app docs

Entry point for everything documented about this web app. Read this before working on the repo.

<!-- verified against: uncommitted scaffold @ 2026-12-06 (move to the commit SHA once the scaffold lands) -->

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

## Tooling (Vite+ / vp)

- One root `vite.config.ts` governs everything; nested lint/fmt configs are disabled in Vite+ mode:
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
