import * as React from 'react';
import { Icon } from '../../atoms/icon';
import { Modal, ModalConfirm } from '../../components/modal';

/**
 * BulkActionFailedModal — when some of a bulk change did not go through: **"Added Values Failed to Update"**, "2 of 5 added values failed to update Urgency to High", then each
 * one that failed with **why** in red, and **Got it**. Built to Figma's `Bulk_Action_Failed_Update_Summary_Popup`.
 *
 * It names *which* AVs and *why* (the note on the design is "Which AVs and Why"), so a person can fix them rather than guess. The ones that worked are not listed: the success
 * toast already said so.
 *
 * **In Deleted Values** (AV VCP-14510) pass `action` instead of `property` and `value`: "Some Added Values weren’t restored", "2 of 5 weren’t restored. They stay selected."
 *
 * **It does nothing itself**: `onClose` is Got it and the ✕. The reasons are the server's words, passed in. **When the server gives none**, the line says what to do next instead
 * of standing empty: contact the domain admin, or, for an Admin (`admin`), who can't contact themselves, try again or report it (decided 23 Dec 2026).
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface BulkActionFailure {
  /** "VCP-12345". */
  ref: string;
  title: string;
  /** Where the Added Value is. Given, the reference is a blue link that opens it in a new tab; without one it is plain grey text. */
  href?: string;
  /** Why it failed, in the server's words. Leave it out when the server doesn't say: the line then says what to do next. */
  reason?: string;
}

/** What Deleted Values does to several AVs at once. */
export type BulkDeletedValuesAction = 'restore' | 'delete-permanently';

interface BulkActionFailedBase {
  open: boolean;
  onClose: () => void;
  /** How many were in the change. */
  total: number;
  failures: readonly BulkActionFailure[];
  /**
   * The person looking is an Admin of this domain. It picks what a failure without a `reason` says. Default `false`. Not for a Project
   * Manager, who has a domain admin to contact and gets the default line (decided 23 Dec 2026).
   */
  admin?: boolean;
}

export type BulkActionFailedModalProps = BulkActionFailedBase &
  (
    | {
        /** What was being changed: "Urgency". */
        property: string;
        /** What to: "High". */
        value: string;
        action?: undefined;
      }
    | {
        /** Restoring or permanently deleting from Deleted Values, in place of `property` and `value`. */
        action: BulkDeletedValuesAction;
        property?: undefined;
        value?: undefined;
      }
  );

/* What a failure says when the server gave no reason. An Admin can't be told to contact an Admin. */
const NO_REASON = {
  default: 'Something went wrong. Contact your domain admin.',
  admin: 'Something went wrong. Try again, or report a problem.',
};

const DELETED_VALUES: Record<BulkDeletedValuesAction, { title: string; done: string }> = {
  restore: { title: 'restored', done: 'restored' },
  'delete-permanently': { title: 'deleted', done: 'deleted permanently' },
};

const headingFor = ({ action, property, value, total, failures }: BulkActionFailedModalProps) => {
  const failed = failures.length;
  if (!action) {
    return { title: 'Added Values Failed to Update', description: `${failed} of ${total} added values failed to update ${property} to ${value}` };
  }
  const { title, done } = DELETED_VALUES[action];
  return {
    /* "Some" only when some did go through. */
    title: `${failed < total ? 'Some ' : ''}Added Values weren’t ${title}`,
    description: failed === 1 ? `1 of ${total} wasn’t ${done}. It stays selected.` : `${failed} of ${total} weren’t ${done}. They stay selected.`,
  };
};

export function BulkActionFailedModal(props: BulkActionFailedModalProps) {
  const { open, onClose, failures, admin } = props;
  const { title, description } = headingFor(props);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="lg"
      footer={
        <ModalConfirm onClick={onClose}>Got it</ModalConfirm>
      }
    >
      <ul className="m-0 flex list-none flex-col gap-6 p-0 font-sans">
        {failures.map((failure) => (
          <li key={failure.ref} className="flex min-w-0 flex-col gap-1">
            <span className="flex min-w-0 gap-1 text-body-sm-regular">
              {failure.href ? (
                <a
                  href={failure.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-sm text-text-link-default hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused"
                >
                  {failure.ref}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <span className="shrink-0 text-text-tertiary">{failure.ref}</span>
              )}
              <span className="min-w-0 truncate text-text-primary" title={failure.title}>
                {failure.title}
              </span>
            </span>
            <span className="flex items-center gap-1.5 text-body-sm-regular text-accent-critical-outline-content-default">
              <Icon name="warning-circle-fill" size="sm" aria-hidden="true" className="shrink-0" />
              {failure.reason?.trim() || (admin ? NO_REASON.admin : NO_REASON.default)}
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
BulkActionFailedModal.displayName = 'BulkActionFailedModal';
