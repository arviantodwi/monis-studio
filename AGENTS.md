## Project docs (web app)

Docs belong to their own scope. This repo is a single Next.js app, so `docs/` at the repo root is the only docs root. Before working in the repo, read `docs/index.md`; when your changes touch a documented topic, update that topic file in the same task and move its `verified against` comment to the new commit SHA and date. Do not create nested package docs or edit docs outside `docs/`.

Docs use progressive disclosure: `docs/index.md` is the short map, not the manual. Put one concern per topic file under `docs/` or `docs/studio/`, link it from the index, and do not duplicate detail across docs.

## Work time log

Track agent time on this project in `TIMELOG.md`. Time starts when you begin real work on the project and ends when the run completes; read it from `date` where possible, otherwise estimate and round up to the nearest 5 minutes, with a 5 minute minimum for any run that changes files. Add the run to the `Added` column, compute the new running total, and append a row with the local date (`date +%F`), the time in `Xh Ym` format, the new total, and a short note on what was done. Update the summary total in the file to the last row's total in the same edit and never reset it. Only log runs that actually change the project; skip trivial questions and chit-chat. If `TIMELOG.md` is missing, create it; `README.md` links to it, keep that section intact.

## Tooling (Vite+ / pnpm)

- Single-package repo: the Next.js app lives at the repo root, managed by Vite+ (project-local `vite-plus`, `vp` CLI; global install also present). `packageManager: pnpm@12.21.0` — `vp install` / `vp add` / `vp remove` drive pnpm underneath.
- One root `vite.config.ts` governs format (Oxfmt), lint (Oxlint), and type-check for the whole package. There are no nested packages or nested lint/fmt configs.
- **pnpm only.** npm is gone from this repo; running npm installs here would recreate `package-lock.json` and an npm `node_modules` layout. Manage deps with `vp install` / `vp add` / `vp remove` (or plain `pnpm`).
- Repo-root scripts: `pnpm dev` / `build` / `start` run Next.js directly (`next dev` / `next build` / `next start`); `pnpm lint` / `format` / `check` call `vp lint` / `vp fmt` / `vp check`. Do not point the dev/build/start scripts at `vp run dev` etc. — a script that invokes `vp run <itself>` is a self-reference, and Vite Task prunes it to a silent no-op.
- Unit tests run with `vp test run`. The committed end-to-end suite is Playwright in `e2e/`: `pnpm test:e2e`, or `pnpm test:e2e:ui` for the interactive runner.
- **After every change to files the toolchain supports** (currently TS/TSX, CSS, JSON/JSONC, Markdown in this repo), agents run `vp check --fix` from the repo root before ending the task, and fix anything it still reports. Clean format + lint is part of every change, not a commit-time step.

## Browser verification

Verify in a browser only when explicitly asked. Ad-hoc browser verification, outside the committed Playwright suite, uses only the Chrome DevTools MCP, never Pencil Browser. Playwright (`pnpm test:e2e`) is the committed E2E suite, not ad-hoc verification.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
