# About the Project

Monis Studio is a web configurator for renting a workspace setup. You can place a desk, chair, monitor, and lamp in a room, switch between Room View and Desk View, change the Day/Night lighting, and send the setup to a rental cart.

The main part I built is the Studio configurator: placement, drag and drop, two camera views, lighting, cart, and saved setup.

## Stack

- **Next.js 16.5.0** with the App Router and Turbopack
- **React 19.3.1** with React Compiler enabled
- **Tailwind CSS 4.3.5** using the CSS-first v4 setup
- **Jotai 3.1.0** for shared Studio state
- **TypeScript 5**
- **Vite+** (`vp`) for format, lint, type-check, and tests
- **pnpm 12.21.0** as the package manager

The app uses Next.js Cache Components. Data fetching that needs caching should follow the `use cache` and Suspense rules in the Next.js docs.

## Project structure

```text
.
├─ src/
│  ├─ app/           Next.js routes, layouts, and global CSS
│  ├─ components/    presentational components, grouped by feature
│  │  ├─ home/
│  │  └─ studio/
│  │     ├─ cart/
│  │     ├─ catalog/
│  │     ├─ configurator/
│  │     ├─ scene/
│  │     └─ shell/
│  ├─ hooks/         custom hooks for state, effects, and event logic
│  ├─ lib/           pure business logic and browser-side helpers
│  ├─ state/         Jotai atoms, storage, and React contexts
│  └─ config/        static data, image paths, and constants
├─ docs/             app documentation and implementation notes
├─ e2e/              Playwright end-to-end specs
├─ public/           images, brand assets, and Studio artwork
└─ scripts/          asset build scripts
```

The rule I used is simple: components render, hooks handle state and effects, `lib` calculates, `state` stores, and `config` declares. Imports only go downward:

```text
app -> components -> hooks -> state/lib -> config
```

`src/lib/architecture.test.ts` checks that `src/components` only contains `.tsx` files and component tests, and that the import direction stays one-way.

## Run locally

```bash
pnpm install
pnpm dev
```

Useful checks:

```bash
vp test run
pnpm test:e2e
vp check --fix
pnpm build
```

The first Playwright run needs a browser: `pnpm exec playwright install --with-deps chromium`.

The first `vp check` in a fresh clone needs `.next/types`. Run `pnpm build` before it if the type check reports missing Next.js globals.

## Where to start

If you are an agent working on this repo, read [AGENTS.md](AGENTS.md) first. It contains the project rules, tooling, commit policy, and browser verification rules.

Then read [docs/index.md](docs/index.md). It is the short map of the app; follow the topic doc for the area you change, whether that is the Studio, the cart, the tooling, or the tests.

## Why Jotai

I chose Jotai because it is simple to scaffold and lighter than Zustand or Redux. The Studio state is small and shared by only a few screens: the setup, the Day/Night theme, the camera view, the hydration flag, and the workspace key. Jotai atoms let me keep those values separate without a large store or a lot of extra setup code. Persistence also stays small: one atom uses a custom storage adapter, and the cart values are derived atoms.

For this project, Redux would add more structure than I need. Zustand would also work, but Jotai's atom model fits the way the Studio state is split.

## Why pen.dev

I used pen.dev as the design tool. It is fully agentic, and it is becoming a significant Figma replacement for design work. The built-in support for `design -> code -> visual test` (they called it "Spacetime") is the part I find irreplaceable. I can keep the design source and the implementation close, instead of translating a static design by hand.

For this project, that meant I could move from a design change to the component and its test without a separate handoff step.

## Work time

Agent work time on this project is tracked in [TIMELOG.md](TIMELOG.md). Each completed run adds its time to the running total there.
