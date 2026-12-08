import * as React from 'react';
import { cn } from '../../lib/cn';
import type { HandoffFlowUnavailableDomains } from '../../lib/handoff-flow-route';
import { HandoffFlowAVList, HandoffFlowAVListToggle } from '../../components/handoff-flow-av-list';
import { Modal, ModalConfirm } from '../../components/modal';
import { PageTitle } from '../../components/page-title';
import { ConfirmDeleteModal } from '../confirm-delete-modal';
import { HandoffFlowEditorModal, type HandoffFlowEditorMode, type HandoffFlowEditorResult } from '../handoff-flow-editor-modal';
import { HandoffFlowLibrary, type HandoffFlowLibraryFlow } from '../handoff-flow-library';

/**
 * HandoffFlowsPage — the main content of the **Handoff Flows** page: the title, the list of flows (`HandoffFlowLibrary`), and the dialogs behind
 * it: add, edit and duplicate (`HandoffFlowEditorModal`) and delete (`ConfirmDeleteModal`). It goes in `AppShell`'s `page` slot.
 * Part of the V2 Handoff Flows feature (AV VCP-14289).
 *
 * - **Two views.** A domain's page (`domain` given) lists the flows assigned to that domain, and new flows are assigned
 *   to it. The Super Admin's page (no `domain`) lists every domain's flows with the domain each is assigned to, a filter
 *   by that domain, and in the dialog a choice of domain for each new flow.
 * - **As wide as it needs.** The list stops at a reading width (`max-w-4xl`) on a wide screen: a flow's row is its name,
 *   its route and a ⋮, and a full-width row only spread them apart.
 * - **A flow AVs use can't be deleted** (decided 7 Dec 2026). Delete on a flow in use (`usedBy`) opens "You can't delete
 *   this flow" instead of the confirm: how many AVs use it, the list of them (`usedOn`, `HandoffFlowAVList`) and Close. Its edit
 *   dialog keeps the steps (`HandoffFlowEditorModal`). Drafts don't count: a deleted flow's Drafts lose their choice.
 * - **Rights are the caller's.** `canManage={false}` (a User the Super Admin let in) draws a read-only list.
 * - **It holds which dialog is open, not the data.** `onSave` and `onDelete` hand over what was asked. Return a promise
 *   and the page shows the save in flight, closes the dialog when it resolves, and keeps the dialog open with the error
 *   when it rejects (the error's `message` is shown). Raising the toast is the app's (`toast(changesSaved())`).
 * - **Focus is never dropped.** A closed dialog gives focus back to what opened it. A deleted flow's ⋮ goes with its row, so
 *   after a delete focus goes to the flow now in its place, else the one before, else Add Flow.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface HandoffFlowsPageSaveContext {
  mode: HandoffFlowEditorMode;
  /** The flow being edited or duplicated. */
  flow?: HandoffFlowLibraryFlow;
}

export interface HandoffFlowsPageProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** The page's `h1`. */
  title?: string;
  /** Every flow the viewer can see: one domain's, or (Super Admin) every domain's. */
  flows: readonly HandoffFlowLibraryFlow[];
  /** Every domain, in the order to list them: the steps a flow can take, and the domains a Super Admin assigns flows to. */
  domains: readonly string[];
  /** Each domain's own stages after In Progress, for Customize in the dialog: `{ Development: ['For review', …] }`. */
  domainStages?: Readonly<Record<string, readonly string[]>>;
  /** Domains that can't take new AVs, and why: their flows are tagged, and the editor won't let a step choose them. */
  unavailableDomains?: HandoffFlowUnavailableDomains;
  /** The domain whose page this is. Leave it out for the Super Admin's page of every domain's flows. */
  domain?: string;
  /** `false` for a viewer who may open the page but not change it. */
  canManage?: boolean;
  status?: 'ready' | 'loading' | 'error';
  onRetry?: () => void;
  onSave: (result: HandoffFlowEditorResult, context: HandoffFlowsPageSaveContext) => void | Promise<void>;
  onDelete: (flow: HandoffFlowLibraryFlow) => void | Promise<void>;
}

type Dialog =
  | { kind: 'edit'; mode: HandoffFlowEditorMode; flow?: HandoffFlowLibraryFlow }
  | { kind: 'delete'; flow: HandoffFlowLibraryFlow }
  | { kind: 'in-use'; flow: HandoffFlowLibraryFlow }
  | null;

/** How many AVs use a flow: proposed or under way. */
const inUseOf = (f: HandoffFlowLibraryFlow) => f.usedBy ?? f.usedOn?.length ?? 0;
const messageOf = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Something went wrong.');

export function HandoffFlowsPage({
  className,
  title = 'Handoff Flows',
  flows,
  domains,
  domainStages,
  unavailableDomains,
  domain,
  canManage = true,
  status,
  onRetry,
  onSave,
  onDelete,
  ...props
}: HandoffFlowsPageProps) {
  const [dialog, setDialog] = React.useState<Dialog>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | undefined>();
  const [ownerFilter, setOwnerFilter] = React.useState('');
  const [listOpen, setListOpen] = React.useState(false);
  const ids = { sentence: React.useId(), list: React.useId() };
  const listRef = React.useRef<HTMLDivElement>(null);
  /* A deleted flow's row takes focus with it. Where the row was: the flow now in its place gets focus, else the one before, else Add Flow. */
  const [refocus, setRefocus] = React.useState<number | null>(null);
  const superAdmin = !domain;
  const ownerOf = (f: HandoffFlowLibraryFlow) => f.owner ?? f.steps[0];

  const shown = superAdmin && ownerFilter ? flows.filter((f) => ownerOf(f) === ownerFilter) : flows;
  const takenNames = React.useMemo(() => {
    const byOwner: Record<string, string[]> = {};
    flows.forEach((f) => (byOwner[ownerOf(f)] ??= []).push(f.name));
    return byOwner;
  }, [flows]);

  /* Once the dialog has closed and given its own focus back (to a ⋮ that is gone), hand focus on. */
  React.useEffect(() => {
    if (refocus === null || dialog) return;
    const id = window.setTimeout(() => {
      const root = listRef.current;
      const rows = root ? Array.from(root.querySelectorAll<HTMLElement>('ul > li')) : [];
      const row = rows[Math.min(refocus, rows.length - 1)];
      (row?.querySelector<HTMLElement>('button[aria-haspopup]') ?? root?.querySelector<HTMLElement>('section button'))?.focus();
      setRefocus(null);
    }, 0);
    return () => window.clearTimeout(id);
  }, [refocus, dialog]);

  const open = (next: Dialog) => {
    setError(undefined);
    setListOpen(false);
    setDialog(next);
  };
  const close = () => {
    setError(undefined);
    setDialog(null);
  };

  /* Run the app's handler: in flight while its promise is, closed when it resolves, open with the error when it rejects. */
  const run = async (work: () => void | Promise<void>, after?: () => void) => {
    setBusy(true);
    setError(undefined);
    try {
      await work();
      setDialog(null);
      after?.();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const editing = dialog?.kind === 'edit' ? dialog : null;
  const deleting = dialog?.kind === 'delete' ? dialog : null;
  const blocked = dialog?.kind === 'in-use' ? dialog : null;
  const blockedOn = blocked?.flow.usedOn?.length ? blocked.flow.usedOn : undefined;

  return (
    <div className={cn('flex min-w-0 flex-col font-sans', className)} {...props}>
      <PageTitle title={title} />
      <div ref={listRef} className="flex min-w-0 flex-col gap-4 px-8 pb-8">
        <HandoffFlowLibrary
          className="w-full max-w-4xl"
          flows={shown}
          unavailableDomains={unavailableDomains}
          status={status}
          onRetry={onRetry}
          showOwner={superAdmin}
          title={superAdmin ? 'All flows' : `${domain}’s flows`}
          description={
            superAdmin
              ? 'Each flow is assigned to one domain, and only that domain can send work along it.'
              : undefined
          }
          domainFilter={superAdmin ? { options: domains, value: ownerFilter, onChange: setOwnerFilter } : undefined}
          onAdd={canManage ? () => open({ kind: 'edit', mode: 'add' }) : undefined}
          onEdit={canManage ? (flow) => open({ kind: 'edit', mode: 'edit', flow }) : undefined}
          onDuplicate={canManage ? (flow) => open({ kind: 'edit', mode: 'duplicate', flow }) : undefined}
          onDelete={canManage ? (flow) => open(inUseOf(flow) > 0 ? { kind: 'in-use', flow } : { kind: 'delete', flow }) : undefined}
        />
      </div>

      {canManage && (
        <HandoffFlowEditorModal
          open={!!editing}
          onClose={close}
          mode={editing?.mode}
          flow={editing?.flow}
          owner={domain}
          domains={domains}
          domainStages={domainStages}
          unavailableDomains={unavailableDomains}
          takenNames={takenNames}
          saving={busy}
          error={editing ? error : undefined}
          onSave={(result) => editing && run(() => onSave(result, { mode: editing.mode, flow: editing.flow }))}
        />
      )}
      {canManage && (
        <ConfirmDeleteModal
          open={!!deleting}
          onClose={close}
          onConfirm={() => {
            if (!deleting) return;
            const at = shown.findIndex((f) => f.id === deleting.flow.id);
            void run(() => onDelete(deleting.flow), () => setRefocus(Math.max(at, 0)));
          }}
          itemLabel="Flow"
          itemName={deleting?.flow.name ?? ''}
          title="Delete this flow?"
          description={
            <>
              It is no longer offered for new AVs. This can’t be undone.
              {deleting && error && (
                <span role="alert" className="mt-2 block text-accent-critical-outline-content-default">
                  The flow wasn’t deleted. {error}
                </span>
              )}
            </>
          }
          loading={busy}
        />
      )}
      {canManage && (
        <Modal
          open={!!blocked}
          onClose={close}
          title="You can’t delete this flow"
          aria-describedby={ids.sentence}
          /* Close is the one answer: a ✕ beside it would be a second "Close", heard twice (as AlreadyReviewedModal). */
          showClose={false}
          size="md"
          footer={<ModalConfirm onClick={close}>Close</ModalConfirm>}
        >
          {blocked && (
            <div className="flex flex-col gap-4">
              <p id={ids.sentence} className="m-0 text-body-md-regular text-text-secondary">
                “{blocked.flow.name}” is in use on{' '}
                {blockedOn ? (
                  <HandoffFlowAVListToggle
                    count={inUseOf(blocked.flow)}
                    expanded={listOpen}
                    controls={ids.list}
                    onClick={() => setListOpen((o) => !o)}
                  />
                ) : (
                  `${inUseOf(blocked.flow)} ${inUseOf(blocked.flow) === 1 ? 'AV' : 'AVs'}`
                )}
                . Remove them from the flow, then delete it.
              </p>
              {blockedOn && listOpen && <HandoffFlowAVList id={ids.list} avs={blockedOn} />}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
HandoffFlowsPage.displayName = 'HandoffFlowsPage';
