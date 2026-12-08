# Studio controls

The shared topbar, catalog, drag previews, and Day/Night lighting. Room geometry lives in [room-view.md](room-view.md).

<!-- verified against: 5b7c6d1 @ 2026-12-08 -->

The workspace and cart share the rounded topbar and Day/Night logo. In the workspace, **Room View** and **Desk View** sit in the center; the three-dot menu on the right contains only **Reset setup**. In the cart, including the delivery confirmation, the only action beside the logo is **Back to studio →** on the right.

The **West Studio** label, Day/Night control, catalog cards and **Rent cost** card share a 1px inset border. In Night it uses white at 12% opacity.

Desk, Chair, Monitor and Lighting share the same photo hover treatment, selected outline and weekly price styling. Each category icon stays at its header’s top-left inset when the accordion opens or its subtitle wraps. All four icons match the title color: near-black in Day and white in Night.

Collapsed headers contain only their title and normal subtitle. In an open category, hovering or keyboard-focusing an available tile changes its subtitle to “Click or drag item to place it on the room” without moving the tiles. Before a desk is placed, “Place desk on the room first to use these items” appears only while hovering a Monitor or Lighting product tile. The header, chevron and gaps keep the normal subtitle.

Each header uses the same 10px chevron as the **Items** disclosure, which lists the selected products.

In Room View, clicking or tapping the light switch on the right wall toggles Day/Night. Its transparent button follows the visible switch plate as the photo crops, shows a pointer on hover, and supports Enter and Space when focused. Furniture and catalog controls in front of it keep their usual interactions.

At night, placed pieces and object previews pick up cool window light on the left and amber light on the right. Each camera retains the finished Night artwork, including the monitor's lighter tint. A change to the projected light, orientation or model updates the canvas before paint.

The workspace controls one fade between the original and Night artwork. A replacement desk, chair or drag preview picks up the current lighting immediately, even mid-fade. In full Night the daylight cutout is invisible; catalog photos keep their daylight appearance.

In either view, click an available product or drag it from its image or label. The white product photo follows the pointer inside the rail, between sections, and in the gutters above and to the right of the rail. It leaves an unlabeled, striped slot with a dashed border.

Only exposed workspace to the left of the rail or directly below it reveals the object preview. The card shrinks around its grip at the crossed edge while the current view’s cutout grows over 90 ms. Desks grow from their center on the wall; chairs, monitors and lamps grow from their contact point on the floor or tabletop. Crossing back reverses the scales, even partway through a transition. With reduced motion, the previews switch immediately.

Releasing on the exposed workspace saves the previewed placement. Releasing in the rail, its gutters, over the cart or controls, or outside the room returns the photo to its slot without changing the setup. The floating card disappears and the original photo zooms from zero to full size over 160 ms, even after scrolling. Reduced motion, Escape and pointer cancellation restore the photo immediately.

## Related docs

- [room-view.md](room-view.md): placement rules in Room View.
- [desk-view.md](desk-view.md): placement rules in Desk View.
- [cart.md](cart.md): the Rent cost card and checkout entry.
