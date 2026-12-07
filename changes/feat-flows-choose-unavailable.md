---
bump: minor
---
### `FlowChoice` / `AcceptPendingAVModal` — a flow that can't take new AVs can't be chosen (December 2026)

Flows design review, 7 December 2026: a flow whose route passes a domain where Flows is off, or that is inactive, can't
take new AVs, so it can't be chosen for one. Figma: VCP Pages - Flows, page Flows, screens 03 (the AV form) and 04 (the
accept dialog).

- **New `unavailableDomains`** on `FlowChoice` and on `AcceptPendingAVModal`'s `flow`, the same map as `FlowsPage`'s:
  `{ Marketing: 'inactive', 'Quality Assurance': 'flows-off' }`.
- **`FlowChoice`:**
  - such a flow is listed but can't be chosen: "Marketing first (can't take new AVs)". No reason there, as an initiator
    doesn't see domain settings;
  - when none of the domain's flows can, **Send it through a flow** is off and one line says "None of Product's flows can
    take new AVs right now, so it stays in Product.";
  - a flow chosen before it stopped taking new AVs (the initiator's proposal, a Draft's choice) stays chosen and shows
    the error at once: "Marketing first can't take new AVs: Marketing is inactive. Choose another flow, or keep it in
    Product." No route under it.
- **`flowChoiceComplete(value, flows, unavailableDomains?)`:** new third argument. With it, a chosen flow that can't
  take new AVs is not complete.
- **`AcceptPendingAVModal`:** opens on such a proposal with the error showing; Confirm moves focus to **Which flow**
  until the Admin chooses another flow or keeps it in the domain.
- **`lib/flow-route`:** new `flowBlockCause`, the reason without its full stop ("Marketing is inactive").

No prop was renamed or removed. Without `unavailableDomains`, nothing changes.
