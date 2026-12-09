import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';
import { PROJECT_MANAGER_AV_RIGHTS, type ProjectManagerRight, type ProjectManagerRights } from '../../lib/project-manager-rights';
import type { AVStatus } from '../status-tag';

/**
 * StatusProgression — the "move this Added Value along" buttons: at most a
 * step back and a step forward, drawn from the lifecycle the viewer is
 * actually allowed to drive.
 *
 * **What this owns, and what it no longer does.** An AV's flow is a fixed
 * spine wrapped around a per-domain middle. This component owns the spine —
 * the moves out of `Draft`, the admin's accept/reject on `Pending`, the
 * initiator/admin decision on `Review`, and the terminal silence on
 * `Completed` — because those are the same in every domain and the
 * application branches on them. `Completed` has one Development-only
 * exception: see `pendingDeploy` below, named in issue #60 (7 Sep 2026).
 *
 * It does **not** own the middle any more. Two domains are defined today —
 * Product has one step, Development has five — and their steps are renameable
 * (issue #68). Nothing here counts domains, so a third costs no change.
 * The domain passes its ordered `chain`; this derives
 * the moves from position in it, exactly as the flow board draws them: one
 * step back, one step forward, and a handoff at the end.
 *
 * ```tsx
 * <StatusProgression role="admin" status="Pending" />
 * <StatusProgression role="assignee" chain={domain.steps} step="in-qa" />
 * ```
 *
 * Read off the Figma `Status Progression Buttons` page (audit, 4 Sep 2026).
 * The eight component sets there were two workflows times four roles; the
 * workflow half is gone, because a workflow is now just a different `chain`,
 * so a new domain adds no sets at all. The role half stays:
 * the same status offers different moves depending on who is looking.
 *
 * **A Project Manager** (VCP v2, decided 9 Dec 2026) on an AV of a project they manage: `role="admin"` with
 * `projectManager={{ rights, as }}`. They get the Admin's buttons where the right the status needs is on
 * (`PROJECT_MANAGER_AV_RIGHTS.progression`), and otherwise only what their own role on the AV gives them (`as`: its
 * initiator, its assignee, or both), as anyone with that role has.
 *
 * Button wording is still the design's own where the design has an opinion —
 * "Move to Handoff", the same for every role. Wording
 * that names a step ("Return to In QA") is built from the step's label,
 * because the label is the only thing that knows what the step is called
 * today.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */

/**
 * One step in a domain's middle. `id` is stable and never shown — it survives
 * a rename, which is the whole point of the split. `label` is what the domain
 * calls the step today, and it is what the user reads.
 */
export interface AVChainStep {
  id: string;
  label: string;
}

/**
 * Who is looking. The design draws a separate set per role because the same
 * status offers different moves depending on the viewer.
 */
export type AVProgressionRole = 'assignee' | 'initiator' | 'assignee-initiator' | 'admin';

/** What a button does, for the caller's switch. */
export type AVTransitionKind =
  | 'move'
  | 'return'
  | 'save-draft'
  | 'submit'
  | 'accept'
  | 'reject'
  | 'handoff'
  | 'deploy';

export interface AVTransition {
  kind: AVTransitionKind;
  /**
   * The destination, on `move` and `return` only — a spine status, or the
   * `id` of a chain step. Never a label: labels change, ids do not.
   */
  to?: string;
  /** What the button says. */
  label: string;
  /** Which `Button` treatment the design gives it. */
  variant: 'primary' | 'secondary' | 'critical-primary';
}

const move = (to: string, label: string): AVTransition => ({
  kind: 'move',
  to,
  label: `Move to ${label}`,
  variant: 'primary',
});
const back = (to: string, label: string): AVTransition => ({
  kind: 'return',
  to,
  label: `Return to ${label}`,
  variant: 'secondary',
});
const saveDraft: AVTransition = { kind: 'save-draft', label: 'Save as Draft', variant: 'secondary' };
const submit: AVTransition = { kind: 'submit', label: 'Submit', variant: 'primary' };
const accept: AVTransition = { kind: 'accept', label: 'Accept', variant: 'primary' };
/**
 * Two different Reject buttons, same `kind`, different `variant` — the
 * design draws them differently depending on lifecycle stage, not role.
 * `reject` (solid, critical-primary) is `Pending`: an initiator's first submission.
 * `rejectSoft` (outline, secondary) is `Review`: a decision made after the
 * assignee has already handed the AV off. Named in issue #60, 7 Sep 2026.
 * `Backlog` uses `rejectSoft` too, as Figma's admin Backlog page draws it.
 */
const reject: AVTransition = { kind: 'reject', label: 'Reject', variant: 'critical-primary' };
const rejectSoft: AVTransition = { kind: 'reject', label: 'Reject', variant: 'secondary' };
const handoff = (label: string): AVTransition => ({ kind: 'handoff', label, variant: 'primary' });
const deploy: AVTransition = { kind: 'deploy', label: 'Deploy', variant: 'primary' };

/**
 * A Project Manager on an AV of a project they manage: the rights the Super Admin's Permissions page saved, and their own role
 * on the AV, if they have one (its initiator, its assignee, or both).
 */
export interface AVProgressionProjectManager {
  rights: ProjectManagerRights;
  as?: Exclude<AVProgressionRole, 'admin'>;
}

/** Only these roles may start an AV moving; the design gives the rest no `Draft` set. */
const CAN_START: readonly AVProgressionRole[] = ['initiator', 'assignee-initiator', 'admin'];

/**
 * The forward button at the end of the chain says "Move to Handoff" for every
 * role (decided 17 November 2026). Figma disagreed with itself: its Design
 * admin set drew a plain "Handoff", its Development admin set and every
 * non-admin set "Move to Handoff"; one action gets one label.
 */
const HANDOFF_LABEL = 'Move to Handoff';

/**
 * The moves a viewer has, for callers that need the list without the buttons
 * — a confirm dialog's copy, a keyboard shortcut map, a test. Returns the
 * design's own order: the step back first, then the step forward.
 *
 * Pass either a spine `status` or a `step` id with the `chain` it belongs to.
 */
export function avTransitions(options: {
  role: AVProgressionRole;
  status?: AVStatus;
  step?: string;
  chain?: readonly AVChainStep[];
  /**
   * Development-only exception, named in issue #60 (7 Sep 2026): an admin
   * hands an AV off (`Confirmed Prod` → Handoff) into a `Completed` that
   * isn't final yet — it still owes a `Deploy` action before the real,
   * terminal `Completed`. Both render identically on `StatusTag` (same
   * tone, same text "Completed"); this flag is the only place the
   * distinction exists, and only the admin who deploys needs it. Not a
   * general concept — most domains' `Completed` has no such gate, and this
   * prop should stay that way rather than growing into one.
   */
  pendingDeploy?: boolean;
  /**
   * With `role: 'admin'`, a Project Manager's rights: the Admin's moves where the status's right is on
   * (`PROJECT_MANAGER_AV_RIGHTS.progression`), otherwise only those of their own role on the AV (`as`), or none.
   */
  projectManager?: AVProgressionProjectManager;
}): readonly AVTransition[] {
  const { role, status, step, chain = [], pendingDeploy = false, projectManager } = options;

  if (role === 'admin' && projectManager) {
    /* A status with no right in the list has no Admin moves either (Rejected, Completed without Deploy). */
    const right = (PROJECT_MANAGER_AV_RIGHTS.progression as Partial<Record<string, ProjectManagerRight>>)[status ?? 'step'];
    if (right && projectManager.rights[right]) return avTransitions({ role, status, step, chain, pendingDeploy });
    /* The right is off: what their own role gives them stays, as it would for anyone with it. */
    return projectManager.as ? avTransitions({ role: projectManager.as, status, step, chain, pendingDeploy }) : [];
  }

  if (status) {
    /* The spine. Every domain shares these, so they stay here. */
    if (status === 'Draft') return CAN_START.includes(role) ? [saveDraft, submit] : [];
    if (status === 'Pending') return role === 'admin' ? [reject, accept] : [];
    /* An admin decides a backlogged AV straight from the Backlog, as Figma's
       admin Backlog page draws it (1094:97734): the outline Reject, as on
       `Review`, and Accept. Moving it back to Pending or Draft is
       `DetailCardMenu`'s. Decided 9 Nov 2026. */
    if (status === 'Backlog') return role === 'admin' ? [rejectSoft, accept] : [];
    /* `Accepted` starts the work; `In Progress` is the last shared step
       before the domain's own chain takes over. Both are spine — the Figma
       `Status_Tag_General` set draws them, and every domain passes through
       them — so the handover lives here rather than in anyone's chain. */
    if (status === 'Accepted' && role !== 'initiator') {
      return [move('In Progress', 'In Progress')];
    }
    if (status === 'In Progress' && role !== 'initiator' && chain.length > 0) {
      return [move(chain[0].id, chain[0].label)];
    }
    /* The decision after handoff — an initiator or admin accepts or sends
       it back, never the assignee who already handed it off. Outline
       Reject, not the solid `Pending` one: see `rejectSoft` above. */
    if (status === 'Review') {
      return role === 'initiator' || role === 'admin' ? [rejectSoft, accept] : [];
    }
    /* The Development-only post-handoff gate — see `pendingDeploy` above. */
    if (status === 'Completed' && pendingDeploy) {
      return role === 'admin' ? [deploy] : [];
    }
    /* Everything else on the spine is terminal or driven elsewhere. The
       design draws an empty frame; an empty toolbar is noise. */
    return [];
  }

  if (!step) return [];
  const i = chain.findIndex((s) => s.id === step);
  /* A step the chain does not contain is not an error worth throwing over —
     a domain can retire a step while an AV still sits on it. Offer nothing
     rather than guessing where it went. */
  if (i < 0 || role === 'initiator') return [];

  const previous = chain[i - 1];
  const next = chain[i + 1];

  return [
    /* The first step returns to `In Progress`, the shared step it came from —
       not to `Accepted`, because accepting is the admin's decision and not
       the assignee's to undo. */
    previous ? back(previous.id, previous.label) : back('In Progress', 'In Progress'),
    next ? move(next.id, next.label) : handoff(HANDOFF_LABEL),
  ];
}

type StatusProgressionBase = Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> & {
  /** Who is looking — the design draws a set per role. */
  role: AVProgressionRole;
  /** A button press. The AV does not move until the caller moves it. */
  onTransition?: (transition: AVTransition) => void;
  /** Disables every button — mid-save, or while the viewer lacks the right. */
  disabled?: boolean;
  /** Spins the forward button. The row keeps its width. */
  loading?: boolean;
  /**
   * With `role="admin"`: the viewer is a Project Manager on an AV of a project they manage. They get the Admin's buttons only
   * where their rights allow, and their own role's (`as`) whatever the rights. See `avTransitions`.
   */
  projectManager?: AVProgressionProjectManager;
};

export type StatusProgressionProps = StatusProgressionBase &
  (
    | {
        /** A spine status. */
        status: AVStatus;
        step?: never;
        /** Needed on `Accepted`, to know which step the domain starts with. */
        chain?: readonly AVChainStep[];
        /** Development-only: see `avTransitions`'s `pendingDeploy` doc. Meaningless outside `status="Completed"`. */
        pendingDeploy?: boolean;
      }
    | {
        /** The `id` of the chain step the AV sits on. */
        step: string;
        status?: never;
        /** The domain's ordered middle. Required — `step` indexes into it. */
        chain: readonly AVChainStep[];
        pendingDeploy?: never;
      }
  );

export const StatusProgression = React.forwardRef<HTMLDivElement, StatusProgressionProps>(
  ({ className, role, status, step, chain, pendingDeploy, projectManager, onTransition, disabled, loading, ...props }, ref) => {
    const transitions = avTransitions({ role, status, step, chain, pendingDeploy, projectManager });
    /* A terminal status has no moves — the design draws an empty frame, and
       an empty toolbar is noise, so we draw nothing. */
    if (transitions.length === 0) return null;

    const here = status ?? chain?.find((s) => s.id === step)?.label ?? 'here';

    return (
      <div
        ref={ref}
        role="group"
        aria-label={`Move this Added Value on from ${here}`}
        className={cn('flex items-center gap-2', className)}
        {...props}
      >
        {transitions.map((t) => (
          <Button
            key={t.kind + (t.to ?? '') + t.label}
            size="sm"
            variant={t.variant}
            disabled={disabled}
            /* Only the forward button spins: it is the one that commits. */
            loading={loading && t.variant !== 'secondary'}
            onClick={() => onTransition?.(t)}
          >
            {t.label}
          </Button>
        ))}
      </div>
    );
  },
);
StatusProgression.displayName = 'StatusProgression';
