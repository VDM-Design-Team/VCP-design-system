import { DEFAULT_TOAST_DURATION, MIN_ACTION_TOAST_DURATION } from './Toast';
import type { ToastOptions } from './ToastProvider';

/**
 * Toast recipes — the messages VCP raises again and again, each one written once.
 *
 * A recipe returns the options for `toast()`, so a page raises it with
 * `toast(changesSaved())` and the tone, the title and the wording are the same
 * wherever it appears. A second argument overrides any option (a longer
 * `duration`, a `dismissLabel` that names the thing). `docs/toast.md` has the
 * table: which recipe, which tone, and when.
 *
 * Only a message that comes up in more than one place earns a recipe. A message
 * said once is just a `toast({ tone, title })` in its page.
 */
/** What was missing: a field to fill in, one thing to pick, or at least one of several. */
export type MissingInputKind = 'fill' | 'select' | 'select-any';

const MISSING_INPUT: Record<MissingInputKind, (field: string) => string> = {
  fill: (field) => `${field} can’t be empty. Please fill it in before submitting.`,
  select: (field) => `Please select a ${field} before submitting.`,
  'select-any': (field) => `Please select at least one ${field} before submitting.`,
};

/**
 * Submit was blocked by a field that is missing. One toast per problem, beside the
 * error under the field (see *The one exception: a blocked Submit*), so it is
 * `announce: false`: the field error already says it. It times out like any other
 * toast, although it is critical: the error under the field stays, so nothing is lost
 * when the toast goes, and several of these can show at once.
 */
export const missingInput = (
  field: string,
  kind: MissingInputKind = 'fill',
  overrides: Partial<ToastOptions> = {},
): ToastOptions => ({
  tone: 'critical',
  title: 'Missing input',
  description: MISSING_INPUT[kind](field),
  announce: false,
  duration: DEFAULT_TOAST_DURATION,
  ...overrides,
});

/** Submit was blocked because a chosen assignee is not available on the chosen dates. Times out, as `missingInput` does. */
export const unavailableAssignee = (overrides: Partial<ToastOptions> = {}): ToastOptions => ({
  tone: 'critical',
  title: 'Assignee unavailable',
  description:
    'A selected assignee is unavailable during the chosen dates. Please change the dates or remove this assignee before submitting.',
  announce: false,
  duration: DEFAULT_TOAST_DURATION,
  ...overrides,
});

/** Something the user edited was kept. */
export const changesSaved = (overrides: Partial<ToastOptions> = {}): ToastOptions => ({
  tone: 'success',
  title: 'Changes saved',
  description: 'Your updates have been saved.',
  ...overrides,
});

/**
 * A save failed and what was typed is still on the page. Critical with no `duration`, so it
 * stays until it is dismissed: it is the only place the failure is said.
 */
export const changesNotSaved = (overrides: Partial<ToastOptions> = {}): ToastOptions => ({
  tone: 'critical',
  title: 'Changes not saved',
  description: 'Something went wrong. Your changes are still here — try again.',
  ...overrides,
});

/**
 * Why a move on the Kanban Board did not happen (Figma K19, K19b). The board moved the card when it was dropped;
 * the server then refused, so the page puts the card back where the server says it is and raises the toast.
 */
export type NotMovedReason =
  /** The save failed (the connection, the server). The card is back in `stage`. Retry sends the same move again. */
  | { reason: 'not-saved'; stage: string; onRetry: () => void }
  /** Someone else moved it first. The board shows it in `stage`, where it is now. No Retry: the move no longer fits. */
  | { reason: 'moved-first'; stage: string }
  /** It was deleted, so its card has left the board. */
  | { reason: 'deleted' }
  /** This person may no longer move it (taken off the Added Value, say). It stays in `stage`. */
  | { reason: 'not-allowed'; stage: string };

const NOT_MOVED = (reference: string, why: NotMovedReason): string => {
  switch (why.reason) {
    case 'not-saved':
      return `${reference} stays in ${why.stage}. Check your connection, then try again.`;
    case 'moved-first':
      return `Someone else moved ${reference} to ${why.stage} first. The board now shows where it is.`;
    case 'deleted':
      return `${reference} was deleted, so its card has left the board.`;
    case 'not-allowed':
      return `You can no longer move ${reference}. It stays in ${why.stage}.`;
  }
};

/**
 * A move on the Kanban Board was refused: one title for every reason, and the message says why. Critical with no
 * `duration`, so it is read out at once and stays until it is dismissed. Only a failed save has **Retry**; dragging
 * the card again does the same. Access turned off and Cycles off are pages of their own, not this toast.
 */
export const addedValueNotMoved = (
  reference: string,
  why: NotMovedReason,
  overrides: Partial<ToastOptions> = {},
): ToastOptions => ({
  tone: 'critical',
  title: 'Added Value not moved',
  description: NOT_MOVED(reference, why),
  ...(why.reason === 'not-saved' ? { actionLabel: 'Retry', onAction: why.onRetry } : {}),
  ...overrides,
});

/** Several Added Values were changed at once: "Status changed to Backlog for 2 Added Values." */
export const bulkUpdated = (
  change: { property: string; value: string; count: number },
  overrides: Partial<ToastOptions> = {},
): ToastOptions => ({
  tone: 'success',
  title: 'Added Values updated',
  description: `${change.property} changed to ${change.value} for ${change.count} Added ${change.count === 1 ? 'Value' : 'Values'}.`,
  ...overrides,
});

/** A draft was thrown away on purpose. Pass the reference to name it. */
export const discarded = (reference?: string, overrides: Partial<ToastOptions> = {}): ToastOptions => ({
  tone: 'success',
  title: 'Draft discarded',
  description: reference ? `Added Value ${reference} was discarded.` : undefined,
  ...overrides,
});

/**
 * Something was deleted and can still be brought back: "Problem set deleted", with **Undo**.
 * It waits `MIN_ACTION_TOAST_DURATION`, since an action on a timer is only usable if there
 * is time to reach it.
 */
export const undoDeletion = (
  item: string,
  onUndo: () => void,
  overrides: Partial<ToastOptions> = {},
): ToastOptions => ({
  tone: 'info',
  title: `${item} deleted`,
  actionLabel: 'Undo',
  onAction: onUndo,
  duration: MIN_ACTION_TOAST_DURATION,
  ...overrides,
});

/**
 * An Added Value was taken off its flow (Remove from flow, `RemoveFromHandoffFlowModal`): a proposal cleared, or a flow under way
 * ended. The title says it all; no ID in it.
 */
export const removedFromHandoffFlow = (overrides: Partial<ToastOptions> = {}): ToastOptions => ({
  tone: 'success',
  title: 'Removed from the flow',
  ...overrides,
});

/* One AV is named; several are counted. */
type Which = string | number;
const several = (which: Which): which is number => typeof which === 'number' && which !== 1;
const subject = (which: Which) => (typeof which === 'string' ? which : `${which} Added ${which === 1 ? 'Value' : 'Values'}`);

/** Restored from Deleted Values (AV VCP-14510): one by its reference, `restored('VCP-14102')`, or several by their number, `restored(3)`. */
export const restored = (which: Which, overrides: Partial<ToastOptions> = {}): ToastOptions => ({
  tone: 'success',
  title: several(which) ? 'Added Values restored' : 'Added Value restored',
  description: `${subject(which)} ${several(which) ? 'are' : 'is'} no longer in Deleted Values.`,
  ...overrides,
});

/** Deleted for good, after `ConfirmDeleteAVModal`: one by its reference, or several by their number. There is no Undo. */
export const deletedPermanently = (which: Which, overrides: Partial<ToastOptions> = {}): ToastOptions => ({
  tone: 'success',
  title: 'Deleted permanently',
  description: `${subject(which)} ${several(which) ? 'were' : 'was'} deleted permanently.`,
  ...overrides,
});

/**
 * One AV couldn't be restored or deleted permanently. Critical with no `duration`, so it stays until it is dismissed. Several at once are
 * `BulkActionFailedModal`'s, which says which ones and why.
 */
export const stillDeleted = (
  reference: string,
  tried: 'restore' | 'delete-permanently',
  overrides: Partial<ToastOptions> = {},
): ToastOptions => ({
  tone: 'critical',
  title: `${reference} wasn’t ${tried === 'restore' ? 'restored' : 'deleted'}`,
  description: 'It’s still in Deleted Values. Try again.',
  ...overrides,
});

/** The search, a filter, the sort, the page or its size changed while rows were selected, so the page cleared the selection. */
export const selectionCleared = (overrides: Partial<ToastOptions> = {}): ToastOptions => ({
  tone: 'info',
  title: 'Selection cleared',
  description: 'The list changed, so nothing is selected.',
  ...overrides,
});
