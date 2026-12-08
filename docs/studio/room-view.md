# Room View

Desk placement math, room furniture, and scale in the room photo. Read [controls.md](controls.md) first for dragging and lighting.

<!-- verified against: 5b7c6d1 @ 2026-12-08 -->

## Studio desk placement

In Room View the desk slides along the wall to the horizontal position of the drop. Both themes use the wall/floor seam measured in the 2752 × 1536 room photos: the rear pads track the axis from `(1009, 1172)` to `(2194, 1353)`. The door sill, raised step and ottoman silhouette bound the chair’s floor plane. Toggling Day/Night keeps item positions, sizes and saved coordinates fixed in both views.

The **outer edge of the left rear foot** stops at the guide’s left end. The left front foot and tabletop can extend past it. The **right tabletop edge** stops at the guide’s right end. If a photo crops an endpoint, that contact stops at the visible room edge instead.

`src/lib/studio/desk-placement.ts` records the rear pads in source-image pixels and matches their angle to the wall while keeping the legs vertical. Remeasure the pads if a cutout changes. The preview, release, keyboard movement, and restored setup use the same geometry.

Room View and its loader both use `public/studio/room-day.webp` and `public/studio/room-night-aligned.webp`. The blue and amber lighting is part of the Night photograph. The floor outline and the switch hitbox are projected directly from native pixels through the backdrop's bottom-aligned cover fit.

Saved chair coordinates still use the 1352 × 760 Day guide. Its width matches the new photos at `2752 / 1352` scale, with about 5.5 native pixels cropped from each vertical end. `src/config/studio/room-photos.json` holds the guide size, photo sizes, switch bounds and asset paths.

Once a desk is in the room, only the pointer’s horizontal position moves it. The pointer can travel above the wall, across controls, or outside the room; releasing keeps the previewed position. Escape and pointer cancellation restore the previous position, and lifting a second finger does not end the drag.

Selecting another catalog model keeps the current midpoint between the rear feet, clamped only if the replacement would cross a wall stop. The first desk starts at the center, or just far enough left to clear the catalog. Dragging a catalog desk into Room View explicitly chooses its position. The studio saves `{ id, t }`, where `t` is that midpoint along the wall; older `x`-based saves are converted and saved depth is ignored.

The 11 placed cutouts keep their calibrated canvas sizes in both views. Their antialiased edges are free of the white product-photo background, including the lamp cable loop, chair caster gaps and front monitor's cable opening. The lamp's placement profile follows its cleaned base rim.

When retouching these PNGs in place, bump `cutoutSearch` in `src/config/studio/cutout-source.mjs` so Next’s image optimizer serves fresh variants to returning visitors. Remeasure contact points if the silhouette changes.

## Room View furniture

- **Chair:** Choose the mesh (`ctSNn`) or upholstered (`hT0rP`) chair, or drag it into the workspace. Its wheels snap to clear floor with space for the desk and foreground ottoman. Moving the desk into that space displaces the chair to a clear spot; switching chairs keeps the current spot when it fits.
- **Monitor and Lighting:** The curved monitor (`OufRJ`) and desk lamp (`yPgMC`) require a desk. Click a tile for a default spot or drag into the workspace to choose a spot on the tabletop; the whole base stays supported, while the screen and arm can overhang. Moving or replacing the desk carries both items, and removing it also removes them.
- **Lamp at the edge:** Drag the lamp to any side of the tabletop to bring its round base flush with that edge. Dropping at a corner seats the base against both adjoining edges. The visible rim sets the limit in either orientation; dragging farther cannot push the foot onto the wall, apron, or floor.
- **Facing and layering:** The lamp always draws in front of the monitor. The lamp artwork reaches left, so it mirrors (`scaleX(-1)`) when it stands left of the monitor; the chair artwork faces right, so it mirrors when it stands right of the desk’s midpoint. Both previews mirror live during a drag. How far right the chair can rest is limited by the visible floor strip in front of the desk.
- Drag a placed item or use the arrow keys (Shift for larger steps). Escape cancels a drag; Delete or the close button on a placed item removes it. Reset in the studio header’s three-dot menu clears the full setup.

**Scale:** On supported desktops, Room View sizes the desks against the full cover-fitted photograph before cropping. At 1024 × 768 a centered desk is about 367 px wide on the 1,183 px photo, the same proportion as on a wider screen. Very shallow crops cap the scale to keep the feet and the full monitor visible.

Oak’s 120–160 cm midpoint and Chalk’s 140 cm both give a 140 cm reference width. Chairs use a 72 cm caster span at mid-wall scale and grow up to 18% toward the foreground.

The monitor and lamp use the scale at the desk's wall position, with calibrated widths of 80 cm and 33.4 cm respectively. The lamp stands about three-quarters as tall as the monitor in both cameras, including at 1024 × 768. These are visualization dimensions.

The existing desk save can also hold `furniture`, with one `{ id, x, y }` per category. Chair coordinates are relative to the room photo; monitor and lamp coordinates are relative to the usable tabletop. The cutouts live in `public/studio/furniture/`; tabletop corners and the desk’s floor footprint are in `src/lib/studio/desk-placement.ts`, and the accessory scales and base measurements are in `src/config/studio/furniture.ts` and `src/lib/studio/furniture-placement.ts`.

## Related docs

- [desk-view.md](desk-view.md): the same setup seen from the front.
- [controls.md](controls.md): catalog, drag previews and lighting.
- [state.md](state.md): how `{ id, t }` and furniture coordinates are saved.
