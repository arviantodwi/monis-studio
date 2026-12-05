## Project docs (web app)

The web app's docs live at `docs/`, with `docs/index.md` as the entry point. Before working on the web app, read `docs/index.md`; when your changes touch anything documented there, update the docs in the same task and move their `verified against` comment to the new commit SHA and date.

## Work time log

Track agent time on this project in `TIMELOG.md`. Time starts when you begin real work on the project and ends when the run completes; read it from `date` where possible, otherwise estimate and round up to the nearest 5 minutes, with a 5 minute minimum for any run that changes files. Add the run to the `Added` column, compute the new running total, and append a row with the local date (`date +%F`), the time in `Xh Ym` format, the new total, and a short note on what was done. Update the summary total in the file to the last row's total in the same edit and never reset it. Only log runs that actually change the project; skip trivial questions and chit-chat. If `TIMELOG.md` is missing, create it; `README.md` links to it, keep that section intact.

## Workspace tooling (Vite+ / pnpm)

- pnpm-workspaces monorepo managed by Vite+ (project-local `vite-plus`, `vp` CLI; global install also present). `packageManager: pnpm@12.21.0` — `vp install` / `vp add` / `vp remove` drive pnpm underneath.
- One root `vite.config.ts` governs format (Oxfmt), lint (Oxlint), and type-check for every package. Vite+ disables nested lint/fmt configs — package-specific settings go in the root config's `overrides`.
- **pnpm only.** npm is gone from this repo; running npm installs here would recreate `package-lock.json` and an npm `node_modules` layout on top of the workspace. Manage deps with `vp install` / `vp add` / `vp remove` (or plain `pnpm`).
- Repo-root scripts (`pnpm dev` / `build` / `start` / `lint` / `format` / `check`) are thin aliases over vp; equivalent direct forms: `vp check`, `vp -C apps/web run dev`, `vp fmt`, `vp lint`.
- **After every change to files the toolchain supports** (currently TS/TSX, CSS, JSON/JSONC, Markdown in this repo), agents run `vp check --fix` from the repo root before ending the task, and fix anything it still reports. Clean format + lint is part of every change, not a commit-time step.

## Browser verification

Verify in a browser only when explicitly asked. When asked, use the Chrome DevTools MCP for browser verification.
