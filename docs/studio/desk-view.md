# Desk View

The front camera, tabletop items, chair travel, and artwork. Room placement lives in [room-view.md](room-view.md).

<!-- verified against: 5b7c6d1 @ 2026-12-08 -->

Desk View looks straight at the same setup. Its camera frames the front of the Oak (`g84GZT`) or Chalk (`cpz6A`) desk below the lighting controls, clear of the catalog. The wall is a perspective-corrected crop of the Day or Night room photo: sunlight, blue reflections and the warm night light are photographic, and neither the floor nor the desk feet are in shot.

- **Desk:** Choose or drop a model into the workspace to keep the current wall position, or use the rail-clear default for the first desk. Move it along the wall in Room View. Deleting it from either view also removes its monitor and lamp, leaving the chair.
- **Tabletop:** The front monitor (`sxbXR`) and the existing lamp share their Room View save. The monitor maps through the four photographed tabletop corners. For the lamp, `src/lib/studio/tabletop-plane.ts` matches the four stops of its rounded base and the physical center across both views, so an edge or corner placement stays on the same edge or corner after switching views. The lamp mirrors around its base to face the monitor.
- **Chair:** A selected chair appears in the foreground even when parked across the room or when it is the only item. The back-facing mesh (`RMZWy`) and upholstered (`tMvdt`) cutouts show the upper 55% of the measured backrest (429 of 780 and 416 of 755 source pixels). Their scale comes from the original 72 cm caster span. The chair keeps its side of the desk and mirrors on the right; entering or leaving the view does not change its saved floor spot.
- **Chair travel:** Dragging or nudging the backrest maps the visible left and right stops to the photographed front corners of the Room View desk. The chair keeps its floor depth where it fits; a blocked corner stops at the nearest horizontal position with caster clearance. A chair parked beyond the desk still appears in frame, and switching views alone does not move it.
- **Editing:** Click a catalog tile, drag it into the workspace, or move a placed item with the arrow keys. Shift takes a larger step; Escape cancels a drag. Change chair depth in Room View.

The retouched front artwork and both 1526 × 988 wall textures ship in `public/studio/deskview/`. The walls retain the same perspective crop, so the front tabletop and its supported items keep their framing. To recreate the backgrounds from the older 1376 × 768 Pencil fills, run `node scripts/build-deskview-assets.mjs "<folder containing the Pencil image fills>" --backgrounds-only`; this replaces the four high-resolution WebPs with detail from those older sources. The script preserves the cleaned PNGs by default. Use `--raw-furniture` only to deliberately replace them with unretouched Pencil artwork.

## Related docs

- [room-view.md](room-view.md): where the desk and chair sit in the room.
- [controls.md](controls.md): the shared catalog and drag behavior.
- [entry.md](entry.md): how both views are preloaded together.
