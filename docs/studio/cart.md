# Rental cart

The Rent cost card, checkout, removal rules, and the delivery confirmation. State flows live in [state.md](state.md).

<!-- verified against: 5b7c6d1 @ 2026-12-08 -->

The **Rent cost** card stays 16px inside the bottom-right of the workspace. Expanding **Items** reveals per-item prices above the total and checkout button, which keep their positions. Only the catalog above the card scrolls. Each edge fades in or out over 180 ms as content passes it; with reduced motion, the mask updates immediately. The Items chevron points up when collapsed and down when expanded.

**Checkout setup** opens `/studio/cart`, which lists every placed item and offers Weekly and Monthly pricing. The month is defined as four weeks. All rates are in USD and include VAT; `src/config/studio/desks.ts` and `src/config/studio/furniture.ts` store the weekly prices in cents.

The studio and cart share the existing saved workspace. Removing a cart item also removes it from the workspace; removing a desk with a monitor or lamp asks for confirmation before removing those tabletop items as well. **Edit setup** returns to the studio.

**Confirm and pay** clears the workspace, cart and saved placements, restores Room View, and closes open workspace controls. **Your delivery is on the way** shows the selected rental period in the checkout’s Day/Night theme. A truck drives along a dashed road and stays still with reduced motion.

**Design new workspace**, **Back to studio →**, the logo and browser navigation back to `/studio` all open the empty workspace in Day. Adding items there and reopening **Checkout setup** shows the new items and their rental total, even when the cart route is cached. Visiting the cart without confirming preserves the existing workspace and lighting.

Checkout is a preview; it does not collect a payment or dispatch a shipment.

## Related docs

- [state.md](state.md): reset, new workspace, and checkout clearing the saved key.
- [controls.md](controls.md): the shared topbar and Rent cost card border.
- [desk-view.md](desk-view.md): tabletop items that belong to a desk removal.
