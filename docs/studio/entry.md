# Entering the Studio

How the workspace becomes ready before it appears. See [state.md](state.md) for the saved setup it restores.

<!-- verified against: 5b7c6d1 @ 2026-12-08 -->

`/studio` shows **Preparing your studio** until the saved setup is restored, the workspace fonts are ready, and the images for both lighting modes, both views, and the catalog have decoded. The progress bar counts completed resources. The Monis asterisk turns while loading and stays still with reduced motion.

`src/config/studio/studio-images.ts` supplies the same image paths and responsive sizes to the loader and the scene. `src/lib/studio/preload.ts` uses Next's `getImageProps` to let the browser select each variant, including the different sizes of catalog and placed furniture. A failed image keeps the workspace hidden; **Retry** loads the missing images, while a failed font needs a page reload.

Room View and Desk View keep their backdrops, original cutouts and shaded furniture mounted together. Switching cameras reveals the prepared scene, including immediately after a drag; the hidden camera cannot receive clicks or keyboard focus. Drag previews use the same decoded sources as placed pieces, and both cameras share the lamp's original image.

After a viewport resize or pixel-density change, the last complete set stays visible while the loader prepares the new sizes in the background. The whole set updates once the selected URLs have decoded; unchanged URLs retain their decoded images. If the connection drops, the current artwork stays usable and the loader retries the missing resources on reconnect.

Returning from the cart reuses the last complete set. Leaving stops new requests from being scheduled. The workspace loading boundary is scoped to `src/app/studio/(workspace)/`: opening `/studio/cart` directly or visiting on a screen below 1024px does not start the scene loader.

## Related docs

- [state.md](state.md): hydration, storage, reset and theme flows.
- [controls.md](controls.md): the workspace controls after entry.
- [architecture.md](../architecture.md): source layout.
