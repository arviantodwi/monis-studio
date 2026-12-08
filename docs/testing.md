# Testing

Vitest covers unit behavior and Playwright covers the committed end-to-end flows. Tooling details live in [tooling.md](tooling.md).

<!-- verified against: be386d0 @ 2026-12-08 -->

## Vitest

`vp test run` runs the Vitest suite through Vite+. Tests sit next to the code as `*.test.ts` / `*.test.tsx` under `src/`, use the same `@/` import alias as the app, and run in `happy-dom` for component tests.

The suite covers pure placement and pricing logic, the Jotai atoms and storage adapter, Studio hooks, component behavior, and the architecture guard in `src/lib/architecture.test.ts`.

```bash
vp test run
```

## Playwright

`e2e/` holds the committed browser suite, and `playwright.config.ts` starts the app on `http://127.0.0.1:3000`. Locally it runs `pnpm dev` and reuses an existing server; in CI it runs `pnpm build && pnpm start`. The suite runs two desktop projects, 1024 × 768 and 1440 × 900, with reduced motion on. See the [Playwright documentation](https://playwright.dev/docs/intro) for the full runner reference.

Install the browser once per machine:

```bash
pnpm exec playwright install --with-deps chromium
```

Run the suite:

```bash
pnpm test:e2e
pnpm test:e2e:ui
```

Coverage:

- **Home:** hero, Studio CTA, cart link, and external links.
- **Studio entry:** loader gating, saved setup restore, and invalid storage fallback.
- **Room View:** pointer drags for desk, chair, monitor, and lamp; keyboard movement; delete; reset; Day/Night controls and localStorage.
- **Desk View:** camera switch, chair travel, tabletop items, and desk deletion.
- **Cart:** item list, weekly and monthly totals, removal confirmation, checkout, delivery page, new empty workspace, and Night theme persistence.
- **Storage:** reload restore, cross-tab storage events, and checkout clearing the saved key.
- **Viewport:** supported 1024 and 1440 layouts, large screens up to 3440 wide without vertical overflow, plus the unsupported notice below 1024.
- **Motion:** one smoke test with reduced motion disabled for the hero headline.

Debugging:

- `pnpm exec playwright test --debug` opens the inspector; append a spec path to debug one file.
- `pnpm exec playwright test --trace on` records a trace for every test; the default is `trace: on-first-retry`.
- Failures leave a screenshot and video under `test-results/`. Open the HTML report in `playwright-report/` with `pnpm exec playwright show-report`.
- Playwright specs do not run in `vp test run`; `vite.config.ts` limits Vitest to `src/**/*.test.{ts,tsx}`.

Playwright is the committed E2E suite. Ad-hoc browser verification outside this suite still uses the Chrome DevTools MCP only when asked.

## Related docs

- [tooling.md](tooling.md): Vite+ configuration and root scripts.
- [architecture.md](architecture.md): the layering rule the architecture test enforces.
