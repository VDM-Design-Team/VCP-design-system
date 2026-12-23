import * as React from 'react';
import { Button } from '../../atoms/button';
import { Banner } from '../../components/banner';
import { Modal, ModalCancel, ModalConfirm } from '../../components/modal';
import type { HandoffFlowDomainBlock } from '../../lib/handoff-flow-route';
import {
  HandoffForm,
  HANDOFF_EVIDENCE_ERROR,
  OVERDUE_REASONS,
  blankHandoffEntry,
  handoffHasEvidence,
  handoffLinksValid,
  type HandoffAttachment,
  type HandoffEntry,
  type OverdueReasonOption,
} from '../handoff-form';

export { OVERDUE_REASONS };
export type { OverdueReasonOption };

/**
 * HandoffAVModal — what an assignee fills in to hand an Added Value on: the
 * date, the links that show the work, and anything attached. When the value is
 * late it also has to say **why**.
 *
 * Read off the Figma `Handoff_AV_Modal` (`5342:78539`, audit batch 4,
 * 11 September 2026), both of its variants.
 *
 * **The form is `HandoffForm`**, the same one `BulkActionHandoffModal` draws for
 * each of several Added Values, so what a handoff asks for is decided in one
 * place: a **Handoff Date**, chosen from the calendar, is **required**; a late
 * value (`overdueDays`: the banner, the reason and the notes) must say **why**;
 * there must be **something to review, at least one demo link or one
 * attachment** (decided 13 Nov 2026); notes are optional, and a link that is
 * typed must be a valid `https://` address. This dialog **asks on submit**: an incomplete handoff is
 * refused with the reason under the field, and focus goes to the first one.
 *
 * **The footer is the domain's.** Product and Governance hand off; Development
 * can hand off *and publish*, which is a third button and a different weight
 * on the other two. That is `_Handoff_AV_Modal_Buttons` in the design, and it
 * is the only thing the domain changes here. The answer is `ModalConfirm`
 * (40 high); Cancel is `ModalCancel`.
 *
 * **On a flow whose next step is at an inactive domain** (`nextStep`, designed 7 Dec 2026, Figma VCP Pages - Flows,
 * 06), the handoff still goes ahead: the AV goes there as Pending and waits until the domain is active again. A warning
 * banner says so first, above the form. Nothing else changes. Handoff Flows off there changes nothing: AVs already on a flow
 * finish it (Domain settings, decision 6).
 *
 * Uncontrolled, like `ReportProblemModal`: the draft lives here and leaves once
 * through `onHandoff`, because a handoff is composed and sent in one go. A
 * caller that needs the values as they change should compose `HandoffForm`.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */

/** Which footer the dialog draws. The design gives these two their own set. */
export type HandoffDomain = 'design-governance' | 'development';

/**
 * An AV on a flow: its next step's domain, and why that domain can't take new AVs, if it can't
 * (`unavailableDomains[domain]`, the map `HandoffFlowsPage` takes).
 */
export interface HandoffNextStep {
  domain: string;
  reason?: HandoffFlowDomainBlock;
}

/**
 * The warning a handoff shows when the AV's flow goes on to an inactive domain (Figma VCP Pages - Flows, 06): the handoff
 * still goes ahead, and the AV waits there as Pending. `inactive` draws it; `flows-off` and none draw nothing, since AVs
 * already on a flow finish it. `BulkActionHandoffModal` shows the same banner on that AV's own page, so a single handoff
 * and a bulk one say it in the same words.
 */
export function HandoffNextStepBanner({ nextStep }: { nextStep?: HandoffNextStep }) {
  if (nextStep?.reason !== 'inactive') return null;
  return (
    <Banner tone="warning" title={`${nextStep.domain} is inactive`}>
      It’s the next step of this AV’s flow. After the handoff the AV goes there as Pending and waits until{' '}
      {nextStep.domain} is active again.
    </Banner>
  );
}

export interface HandoffDraft {
  date: string;
  links: string[];
  attachments: File[];
  /** The ids (the names, when none was given) of the files already on the value that were removed here. */
  removedAttachments: string[];
  /** Only present when the dialog was overdue. */
  overdueReason?: string;
  notes?: string;
}

export interface HandoffAVModalProps {
  open: boolean;
  onClose: () => void;
  /** The handoff, once. `publish` is true only from Development's third button. */
  onHandoff: (draft: HandoffDraft, options: { publish: boolean }) => void;
  /** Which footer to draw. */
  domain?: HandoffDomain;
  /**
   * The Added Value being handed off, "VCP-14241 [VCP] Export the Task Log Trail": it goes in the title, "Handoff Added Value: …", as the
   * review dialog names its AV (K4). Pass it wherever the form opens away from the AV's own page, as from the Kanban board. Left out, the
   * title is "Handoff Added Value".
   */
  avName?: string;
  /**
   * How many days late the value is. Pass it to get the design's overdue
   * variant — the banner, the required reason, and the notes field.
   */
  overdueDays?: number;
  /** Files already attached to the value: each a card that previews on click and can be removed. */
  attachments?: readonly HandoffAttachment[];
  /**
   * The AV is on a flow: its next step's domain, and why that domain can't take new AVs, if it can't
   * (`unavailableDomains[domain]`, the map `HandoffFlowsPage` takes). `inactive` shows the warning banner; `flows-off` and none
   * show nothing. Leave it out for an AV that isn't on a flow, or is at its last step.
   */
  nextStep?: HandoffNextStep;
  /** Prefills the date (ISO `yyyy-mm-dd`). The caller owns what "today" means. It starts blank when left out: a handoff date is chosen, not assumed. */
  defaultDate?: string;
  loading?: boolean;
}

export function HandoffAVModal({
  open,
  onClose,
  onHandoff,
  domain = 'design-governance',
  avName,
  overdueDays,
  attachments = [],
  nextStep,
  defaultDate = '',
  loading,
}: HandoffAVModalProps) {
  const formId = React.useId();
  const isOverdue = overdueDays != null;
  const [entry, setEntry] = React.useState<HandoffEntry>(() => blankHandoffEntry(defaultDate));
  const [errors, setErrors] = React.useState<{ date?: string; overdueReason?: string; links?: boolean; evidence?: string }>({});
  /* A fresh form every time it opens: a handoff abandoned half-filled should not come back on the next one. */
  const [session, setSession] = React.useState(0);
  /* `publish` is decided by which button was pressed, and read by the one submit handler the form has. */
  const publishRef = React.useRef(false);

  React.useEffect(() => {
    if (open) return;
    setEntry(blankHandoffEntry(defaultDate));
    setErrors({});
    setSession((n) => n + 1);
  }, [open, defaultDate]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    /* Asked on submit: a date, a reason when late, a link that is typed must be an address, and there is a link or a file to review. */
    const next: typeof errors = {};
    if (!entry.date) next.date = 'Select a handoff date.';
    if (isOverdue && !entry.overdueReason) next.overdueReason = 'Please select a reason before handing off the AV';
    if (!handoffLinksValid(entry)) next.links = true;
    /* A link that is typed wrong is already being asked about; "add a link" on top of it would be noise. */
    else if (!handoffHasEvidence(entry, attachments.length)) next.evidence = HANDOFF_EVIDENCE_ERROR;
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onHandoff(
      {
        date: entry.date,
        links: entry.links.filter((link) => link.trim() !== ''),
        attachments: entry.files,
        removedAttachments: entry.removed,
        ...(isOverdue ? { overdueReason: entry.overdueReason, notes: entry.notes } : {}),
      },
      { publish: publishRef.current },
    );
  };

  /* A fixed error says what is wrong until it is put right, then goes. */
  const change = (next: HandoffEntry) => {
    setEntry(next);
    setErrors((now) => ({
      date: next.date ? undefined : now.date,
      overdueReason: next.overdueReason ? undefined : now.overdueReason,
      links: now.links && !handoffLinksValid(next) ? true : undefined,
      evidence: now.evidence && !handoffHasEvidence(next, attachments.length) ? now.evidence : undefined,
    }));
  };

  const handoffButton =
    domain === 'development' ? (
      <Button
        type="submit"
        form={formId}
        variant="secondary"
        loading={loading && !publishRef.current}
        onClick={() => {
          publishRef.current = false;
        }}
      >
        Handoff
      </Button>
    ) : (
      <ModalConfirm
        type="submit"
        form={formId}
        loading={loading}
        onClick={() => {
          publishRef.current = false;
        }}
      >
        Handoff
      </ModalConfirm>
    );

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={loading}
      title={avName ? `Handoff Added Value: ${avName}` : 'Handoff Added Value'}
      size="md"
      showClose={false}
      footer={
        domain === 'development' ? (
          <>
            {/* A step down in weight so the one primary is Handoff & Publish: a plain text `Button` at the footer's size. */}
            <Button variant="tertiary" size="md" type="button" disabled={loading} onClick={onClose}>
              Cancel
            </Button>
            {handoffButton}
            <ModalConfirm
              type="submit"
              form={formId}
              loading={loading && publishRef.current}
              onClick={() => {
                publishRef.current = true;
              }}
            >
              Handoff &amp; Publish
            </ModalConfirm>
          </>
        ) : (
          <>
            <ModalCancel disabled={loading} />
            {handoffButton}
          </>
        )
      }
    >
      {/* The flow's banner comes first, the form's own (Overdue) after it: where the AV goes, then what the form asks. */}
      <div className="flex flex-col gap-6">
        <HandoffNextStepBanner nextStep={nextStep} />
        <form id={formId} noValidate onSubmit={submit}>
          <HandoffForm key={session} overdueDays={overdueDays} attachments={attachments} defaultDate={defaultDate} errors={errors} onChange={change} />
        </form>
      </div>
    </Modal>
  );
}
HandoffAVModal.displayName = 'HandoffAVModal';
