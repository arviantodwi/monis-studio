# Tooling

Vite+, pnpm, root scripts, and the format/lint/type-check workflow. See [testing.md](testing.md) for the test commands.

<!-- verified against: 5b7c6d1 @ 2026-12-08 -->

- One root `vite.config.ts` governs everything; nested lint/fmt configs are disabled in Vite+ mode:
  - **tests**: `vp test run` uses the same `@/` import paths as the app via `resolve.tsconfigPaths`.
  - **lint**: Oxlint with the `nextjs` plugin (rule ids are prefixed `nextjs/`, not `next/`); `options.typeAware` and `options.typeCheck` are both on, so `vp check` also type-checks.
  - **fmt**: Oxfmt with `singleQuote: true` and `sortTailwindcss` pointed at `src/app/globals.css`.
  - No ESLint, no Prettier anywhere in the repo.
- Root scripts: `pnpm dev` / `build` / `start` run Next.js directly (`next dev` / `next build` / `next start`; pointing them at `vp run <name>` would self-reference and be pruned to a silent no-op by Vite Task), `pnpm lint` / `format` / `check` call `vp lint` / `vp fmt` / `vp check`.
- After any change to files the toolchain supports, run `vp check --fix` from the repo root and fix what it reports.
- `vp run build` must run before the first `vp check` in a fresh clone so `.next/types` exists (otherwise type-check reports TS2304 for Next's global `PageProps` / `LayoutProps`).

## Related docs

- [testing.md](testing.md): the unit suite and checks.
- [architecture.md](architecture.md): repo layout and stack.
- [reference.md](reference.md): upstream documentation.
