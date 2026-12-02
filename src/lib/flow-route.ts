/**
 * The route rules of a flow, kept exactly as V2 has them (audit brief ADMIN-D33-01, AV VCP-14289):
 *
 * 1. The owning domain is step 1, fixed.
 * 2. At least one more domain: a route is two steps or more.
 * 3. A domain may come back later in the route, but never twice in a row.
 *
 * One place checks them, so the editor, the Super Admin's bulk Add and any page that saves a flow agree.
 */

/** A step after the owner. `id` is stable across reorders, so a step keeps its focus and its key when it moves. */
export interface FlowStep {
  id: string;
  domain: string;
}

export interface FlowRouteCheck {
  /** Only the owner: no further domain yet. */
  tooShort: boolean;
  /** The indexes (into the later steps) of each step that repeats the step right before it. */
  backToBack: number[];
  /** Neither of the above. */
  valid: boolean;
}

/**
 * Checks a route. `owner` is step 1; `steps` are the ones after it. Pass `owner: ''` when step 1 is not one domain yet
 * (the Super Admin's bulk Add, where each starting domain is checked on its own): step 2 is then not compared with it.
 */
export function checkFlowRoute(owner: string, steps: readonly { domain: string }[]): FlowRouteCheck {
  const backToBack: number[] = [];
  steps.forEach((step, i) => {
    const before = i === 0 ? owner : steps[i - 1].domain;
    if (before && step.domain === before) backToBack.push(i);
  });
  const tooShort = steps.length === 0;
  return { tooShort, backToBack, valid: !tooShort && backToBack.length === 0 };
}
