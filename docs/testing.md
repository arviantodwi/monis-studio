# Testing

Unit tests cover placement math, state, hooks, components, and the source architecture. Tooling details live in [tooling.md](tooling.md).

<!-- verified against: 5b7c6d1 @ 2026-12-08 -->

## Vitest

`vp test run` runs the Vitest suite through Vite+. Tests sit next to the code as `*.test.ts` / `*.test.tsx` under `src/`, use the same `@/` import alias as the app, and run in `happy-dom` for component tests.

The suite covers pure placement and pricing logic, the Jotai atoms and storage adapter, Studio hooks, component behavior, and the architecture guard in `src/lib/architecture.test.ts`.

```bash
vp test run
```

Run the suite before every commit, together with `vp check --fix` and `pnpm build`.

## Related docs

- [tooling.md](tooling.md): Vite+ configuration and root scripts.
- [architecture.md](architecture.md): the layering rule the architecture test enforces.
