import * as React from 'react';
import { Modal } from '../modal';

/**
 * RemoveFromHandoffFlowModal — the question an Admin answers before an Added Value is taken off its flow (designed 7 Dec 2026,
 * Figma VCP Pages - Flows, 07b and 07c). It is how a flow is freed so its steps can be edited, or it can be deleted: a flow
 * AVs use keeps its steps and can't be deleted (`HandoffFlowEditorModal`, `HandoffFlowsPage`). Asked from **Remove from flow** in the AV's
 * ⋯ menu (`DetailCardMenu`).
 *
 * Two questions, by where the flow is:
 *
 * - **Under way** (`state="under-way"`, 07b): removing it **ends the flow**. Every domain's AV of it stays where it is, as an
 *   ordinary AV, and nothing moves on by itself. It can't be undone, so it asks in red (`Modal`'s `critical` tone: an alert
 *   dialog, no ✕, no click outside).
 * - **Proposed** (`state="proposed"`, 07c): the AV is Pending, in the Backlog or Rejected, not accepted yet. Its proposal is
 *   cleared and it stays where it is; a flow can still be chosen when it is accepted. Nothing is lost, so it asks in blue.
 *
 * It asks and reports; it changes nothing. You own `open`: `onConfirm` fires, you remove it, close the dialog, and raise
 * `toast(removedFromHandoffFlow())`.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface RemoveFromHandoffFlowModalProps {
  open: boolean;
  /** Cancel or Escape (and, for a proposed flow, a click outside). Nothing is changed by closing. */
  onClose: () => void;
  /** Remove from flow was pressed. The dialog does not close itself. */
  onConfirm: () => void;
  /** The AV's title, in the question: "Remove “Checkout redesign” from its flow?" */
  avTitle: string;
  /** The flow's name. */
  flowName: string;
  /** `proposed`: not accepted yet, so only the proposal is cleared (blue). `under-way`: removing it ends the flow (red). */
  state: 'proposed' | 'under-way';
  /** The AV's own domain, the one the flow is assigned to. */
  domain: string;
  /** Proposed: the AV's status in `domain`, where it stays. Default `Pending`. */
  status?: 'Pending' | 'Backlog' | 'Rejected';
  /** Under way: the domain the flow is at now. */
  at?: string;
  /**
   * Under way: every domain that has an AV of it, in route order, each named once. Each stays where it is. Default `domain`
   * and `at`.
   */
  domains?: readonly string[];
  /** The removal is in flight: the button spins and nothing closes the dialog until it is done. */
  loading?: boolean;
}

/** "in Product", "in Product and in Development", "in Product, in Development and in Quality Assurance". */
const inEach = (domains: readonly string[]) => {
  const each = domains.map((d) => `in ${d}`);
  return each.length > 1 ? `${each.slice(0, -1).join(', ')} and ${each[each.length - 1]}` : (each[0] ?? '');
};

/** The dialog's message, for a page that needs the same words elsewhere (a test, an audit line). */
export function removeFromHandoffFlowMessage({
  flowName,
  state,
  domain,
  status = 'Pending',
  at,
  domains,
}: Pick<RemoveFromHandoffFlowModalProps, 'flowName' | 'state' | 'domain' | 'status' | 'at' | 'domains'>): string {
  if (state === 'proposed') {
    return `Its proposed flow, “${flowName}”, is cleared. It stays ${status} in ${domain}, and a flow can still be chosen when it’s accepted.`;
  }
  const where = domains && domains.length > 0 ? domains : [...new Set([domain, at ?? domain])];
  return (
    `“${flowName}” is under way${at ? `: it’s at ${at} now` : ''}. Removing it ends the flow. The AV stays where it is ` +
    `${inEach(where)}, as an ordinary AV, and nothing moves on by itself. This can’t be undone.`
  );
}

export function RemoveFromHandoffFlowModal({
  open,
  onClose,
  onConfirm,
  avTitle,
  flowName,
  state,
  domain,
  status,
  at,
  domains,
  loading,
}: RemoveFromHandoffFlowModalProps) {
  const underWay = state === 'under-way';
  const messageId = React.useId();
  return (
    <Modal
      open={open}
      onClose={onClose}
      /* Red when it can't be undone; blue when nothing is lost (Figma 07b, 07c). */
      tone={underWay ? 'critical' : 'default'}
      /* Figma draws no ✕ on either: Cancel is the way out, and a second one would be heard twice. */
      showClose={false}
      size="md"
      title={`Remove “${avTitle}” from its flow?`}
      /* The message is the body, at body size as Figma draws it (four lines would be cramped in the 12 sub-heading), and
         still what describes the dialog. */
      aria-describedby={messageId}
      busy={loading}
      actions={{ confirm: { label: 'Remove from flow', onClick: onConfirm, loading } }}
    >
      <p id={messageId} className="m-0 font-sans text-body-md-regular text-text-secondary">
        {removeFromHandoffFlowMessage({ flowName, state, domain, status, at, domains })}
      </p>
    </Modal>
  );
}
RemoveFromHandoffFlowModal.displayName = 'RemoveFromHandoffFlowModal';
