# Studio state

Jotai store, saved setup, cart atoms, and the reset flows. Read [entry.md](entry.md) for the loader that waits on hydration.

<!-- verified against: 5b7c6d1 @ 2026-12-08 -->

The Studio layout owns one Jotai store per visit. `src/components/studio/shell/studio-setup-provider.tsx` creates the `Provider`; `src/hooks/studio/use-studio-hydration.ts` restores `monis-studio-placed-desk` with `restoreSetup` before it marks `hydratedAtom`, and `src/hooks/studio/use-studio-route-theme.ts` opens a new workspace in Day at `/studio` while leaving the delivery page in its current theme.

`src/state/studio/atoms.ts` holds the setup, hydration flag, Day/Night theme, camera view and workspace key. `cartItemsAtom` and `weeklyTotalAtom` derive the cart from the setup. `resetStudioAtom` clears the setup to Room View in Day; `startNewWorkspaceAtom` also clears the setup and view but increments the workspace key and keeps the theme, so the delivery confirmation stays in Night. `studioSetupStorage` in `src/state/studio/setup-storage.ts` serializes with `serializeSetup`, removes the key for an empty setup, normalizes legacy saves, and listens for storage events from other tabs. Workspace and cart read the same atoms, so checkout clears the saved workspace once and the next `/studio` visit starts empty in Room View.

## Related docs

- [entry.md](entry.md): the loading sequence before the store is ready.
- [cart.md](cart.md): checkout and delivery use the same atoms.
- [architecture.md](../architecture.md): layering rules for state and lib.
