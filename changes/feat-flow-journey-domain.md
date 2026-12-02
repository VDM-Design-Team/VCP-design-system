---
bump: minor
---
### `FlowJourney` — a proposed flow names the Admin who decides (December 2026)

Found reviewing the prototype on 4.0.0: a proposed flow's card named the route's **first step** as the domain whose
Admin decides, which since 4.0.0 can be another domain than the AV's. `FlowJourney` takes a new optional **`domain`**,
the AV's own (as `FlowChoice` does): "Proposed by Marvin Ode. Development’s Admin decides when accepting it, and can
change it." When the route starts elsewhere, it adds "It goes to **Design (BESA)** first.", as the accept dialog says.
Left out, the first step is taken, as before. New story **Proposed, starts elsewhere**.

`FlowRoute`'s docs no longer call the first step the flow's owner: it is where the work starts.
