/**
 * The route rules of a flow (AV VCP-14289). One place checks them, so the editor and any page that saves a flow agree.
 *
 * Since 4.0.0 (decided 2 Dec 2026) a flow is **assigned to one domain**, the only one that can send work along it, and
 * its route can **start at any domain**, that one or another. The rules:
 *
 * 1. A route has a Start step and a Last step, and as many steps between them as needed: two steps or more.
 * 2. Every step names a domain.
 * 3. A domain may come back later in the route (Start and Last can be the same domain), but never twice in a row.
 *
 * Each step can also leave out some of its domain's **stages** (`skip`): an AV at that step goes from the stage before a
 * left-out one straight to the one after. A step always ends at its last stage, Completed.
 */

/** A step of a route. `id` is stable across edits, so a step keeps its focus and its key. */
export interface HandoffFlowStep {
  id: string;
  /** The step's domain. `''` while none is chosen yet. */
  domain: string;
  /** The stages this step leaves out, by name (see `handoffFlowStepStages`). Empty or absent: every stage. */
  skip?: readonly string[];
}

export interface HandoffFlowStepsCheck {
  /** The indexes of steps with no domain chosen. */
  missing: number[];
  /** The indexes of steps whose domain is the same as the step right before. */
  backToBack: number[];
  /** Two steps or more, and neither of the above. */
  valid: boolean;
}

/** Checks every step of a route, Start first. */
export function checkHandoffFlowSteps(steps: readonly { domain: string }[]): HandoffFlowStepsCheck {
  const missing: number[] = [];
  const backToBack: number[] = [];
  steps.forEach((step, i) => {
    if (!step.domain) missing.push(i);
    else if (i > 0 && step.domain === steps[i - 1].domain) backToBack.push(i);
  });
  return { missing, backToBack, valid: steps.length >= 2 && missing.length === 0 && backToBack.length === 0 };
}

/** VCP's statuses an AV goes through at a step, around the domain's own stages. */
export const HANDOFF_FLOW_STAGE = {
  draft: 'Draft',
  pending: 'Pending',
  inProgress: 'In Progress',
  handoff: 'Handoff',
  completed: 'Completed',
} as const;

/**
 * The stages of one step, in order: Draft (the Start step only: an AV is drafted where the flow starts), Pending,
 * In Progress, the domain's own stages after it (Development: For review … Confirmed prod), Handoff, Completed. The last,
 * Completed, can't be left out.
 */
export function handoffFlowStepStages(ownStages: readonly string[] = [], { start = false }: { start?: boolean } = {}): string[] {
  return [
    ...(start ? [HANDOFF_FLOW_STAGE.draft] : []),
    HANDOFF_FLOW_STAGE.pending,
    HANDOFF_FLOW_STAGE.inProgress,
    ...ownStages,
    HANDOFF_FLOW_STAGE.handoff,
    HANDOFF_FLOW_STAGE.completed,
  ];
}

let nextId = 0;
/** A new step with a stable id: `newHandoffFlowStep()` for an empty one. */
export function newHandoffFlowStep(domain = '', skip?: readonly string[]): HandoffFlowStep {
  return { id: `flow-step-${(nextId += 1)}`, domain, ...(skip && skip.length ? { skip } : {}) };
}

/** Steps from a saved route and its left-out stages (`skip[i]` for step `i`). An empty route gives an empty Start and Last. */
export function toHandoffFlowSteps(route: readonly string[] = [], skip: readonly (readonly string[] | undefined)[] = []): HandoffFlowStep[] {
  if (route.length === 0) return [newHandoffFlowStep(), newHandoffFlowStep()];
  return route.map((domain, i) => newHandoffFlowStep(domain, skip[i]));
}

/* ---- Before 4.0.0 ---- */

/** @deprecated Since 4.0.0 a route can start at any domain: use `checkHandoffFlowSteps` on every step. */
export interface HandoffFlowRouteCheck {
  /** Only the owner: no further domain yet. */
  tooShort: boolean;
  /** The indexes (into the later steps) of each step that repeats the step right before it. */
  backToBack: number[];
  /** Neither of the above. */
  valid: boolean;
}

/**
 * @deprecated Since 4.0.0 a route can start at any domain: use `checkHandoffFlowSteps`. Checks a route whose step 1 is `owner`
 * and whose later steps are `steps`.
 */
export function checkHandoffFlowRoute(owner: string, steps: readonly { domain: string }[]): HandoffFlowRouteCheck {
  const backToBack: number[] = [];
  steps.forEach((step, i) => {
    const before = i === 0 ? owner : steps[i - 1].domain;
    if (before && step.domain === before) backToBack.push(i);
  });
  const tooShort = steps.length === 0;
  return { tooShort, backToBack, valid: !tooShort && backToBack.length === 0 };
}

/**
 * Why a domain can't take new AVs on a flow (designed 7 Dec 2026): its Super Admin switched **Handoff Flows off** for it, or the
 * domain is **inactive** (Domain settings, decisions 6 and 10). A flow whose route passes one can't take new AVs; AVs
 * already on it carry on (Handoff Flows off) or wait at that step until the domain is active again (inactive).
 */
export type HandoffFlowDomainBlock = 'flows-off' | 'inactive';

/** The domains that can't take new AVs, and why: `{ 'Quality Assurance': 'flows-off', Marketing: 'inactive' }`. */
export type HandoffFlowUnavailableDomains = Readonly<Record<string, HandoffFlowDomainBlock>>;

/** The domains on a route that can't take new AVs, each once, in route order. Empty: the flow takes new AVs. */
export function handoffFlowBlocks(
  route: readonly string[],
  unavailable: HandoffFlowUnavailableDomains = {},
): { domain: string; reason: HandoffFlowDomainBlock }[] {
  const seen = new Set<string>();
  const blocks: { domain: string; reason: HandoffFlowDomainBlock }[] = [];
  for (const domain of route) {
    const reason = unavailable[domain];
    if (reason && !seen.has(domain)) {
      seen.add(domain);
      blocks.push({ domain, reason });
    }
  }
  return blocks;
}

/** The reason without its full stop, to follow a colon: "Handoff Flows is off in Quality Assurance", "Marketing is inactive". */
export const handoffFlowBlockCause = ({ domain, reason }: { domain: string; reason: HandoffFlowDomainBlock }) =>
  reason === 'flows-off' ? `Handoff Flows is off in ${domain}` : `${domain} is inactive`;

/** The reason in one sentence, the same wherever it shows: "Handoff Flows is off in Quality Assurance.", "Marketing is inactive." */
export const handoffFlowBlockReason = (block: { domain: string; reason: HandoffFlowDomainBlock }) => `${handoffFlowBlockCause(block)}.`;

/** The reason after a domain's name in a list of domains: "Quality Assurance (Handoff Flows is off)", "Marketing (inactive)". */
export const handoffFlowBlockLabel = (domain: string, reason: HandoffFlowDomainBlock) =>
  `${domain} (${reason === 'flows-off' ? 'Handoff Flows is off' : 'inactive'})`;
