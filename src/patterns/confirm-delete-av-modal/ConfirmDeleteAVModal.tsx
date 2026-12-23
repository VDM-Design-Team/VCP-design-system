import * as React from 'react';
import { Modal, ModalCancel, ModalConfirm } from '../../components/modal';
import { Banner, type BannerProps } from '../../components/banner';
import { Field } from '../../components/field';
import { Icon } from '../../atoms/icon';
import { Input } from '../../atoms/input';
import { Textarea } from '../../atoms/textarea';

/**
 * ConfirmDeleteAVModal — the confirmation an Added Value has to pass before it
 * is deleted. Read off the Figma `Confirm_Delete_AV_Popup` (`7829:105404`,
 * audit batch 4, 11 September 2026).
 *
 * It is an **alert layout, not the dialog layout `Modal` draws by default**: a
 * warning glyph, then the question, then the consequence, all centred, and the
 * AV's own title underneath so nobody deletes the wrong one. So `Modal`'s
 * header is left unused (`title` omitted, `showClose={false}`) and the heading
 * lives in the body.
 *
 * Not dismissible by a backdrop click — a stray click must not delete anything —
 * and `role="alertdialog"`, so the consequence is part of the announcement.
 * Escape still closes it, as it does on every dialog.
 *
 * **Deleting for good**, from Deleted Values (AV VCP-14510), is this same dialog with other words: spread `permanentDeletion()` into it. One
 * dialog for one AV or several, so they can't drift.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface ConfirmDeleteAVModalProps {
  open: boolean;
  /** Asked to close: Escape, or Cancel. Never fires from the backdrop. */
  onClose: () => void;
  /** The user answered yes. The dialog does not close itself — you own `open`. */
  onConfirm: () => void;
  /** The Added Value's title, shown so the user can see what they are deleting. */
  avTitle?: string;
  /**
   * **Deleting several at once** (the bulk action bar's Delete): one line each — "VCP-12345 Added Value Title Here" — in a read-only field that grows to
   * eight lines and then scrolls (and the dialog itself scrolls if the window is too short for even that). Used instead of `avTitle`.
   */
  avTitles?: readonly string[];
  /**
   * The question, and the dialog's accessible name — one string, so the
   * announced name and the visible heading cannot drift.
   */
  title?: string;
  /** The consequence, under the question. */
  description?: React.ReactNode;
  /**
   * The destructive button's label. **The design says "Complete"**, which is
   * a copy error on a delete confirmation — see docs/confirm-delete-av-modal.md.
   * The default is the word the action actually performs.
   */
  confirmLabel?: string;
  /**
   * Something changed while the dialog was open: an AV dropped out of the list, say. A `Banner` between the consequence and the list, read out
   * when it appears. `permanentDeletion({ dropped })` writes it.
   */
  notice?: BannerProps;
  cancelLabel?: string;
  /** Spins the destructive button while the delete is in flight. */
  loading?: boolean;
}

export function ConfirmDeleteAVModal({
  open,
  onClose,
  onConfirm,
  avTitle,
  avTitles,
  title = 'Are you sure you want to delete?',
  description = 'This action cannot be undone. The item will be permanently removed.',
  confirmLabel = 'Delete',
  notice,
  cancelLabel = 'Cancel',
  loading,
}: ConfirmDeleteAVModalProps) {
  const id = React.useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={loading}
      /* The dialog is named by the heading it renders in its own body, so
         the announced name *is* the visible question. */
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      /* The critical tone *is* this dialog: an alertdialog, no ✕, no backdrop dismissal, and a grey Cancel beside a red answer. */
      tone="critical"
      size="md"
      footer={
        <>
          <ModalCancel>{cancelLabel}</ModalCancel>
          <ModalConfirm loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </ModalConfirm>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 text-center">
          <Icon
            name="warning"
            aria-hidden="true"
            className="mx-auto size-12 text-accent-critical-outline-content-default"
          />
          <h2 id={titleId} className="text-title-md-semibold text-text-primary">
            {title}
          </h2>
          <p id={descriptionId} className="text-caption-md-regular text-text-tertiary">
            {description}
          </p>
        </div>

        {/* Always here, so the notice is announced when it arrives: a live region added together with its words is not read out. Hidden without a
            layout box while it is empty, or it would add a gap. */}
        <div aria-live="polite" className={notice ? undefined : 'sr-only'}>
          {notice && <Banner {...notice} live="off" />}
        </div>

        {/* Read-only: this names what is about to go, it does not collect
            anything. It stays a real field so the title can be selected and
            copied out before the AV disappears. */}
        <Field label="Added Value">
          {avTitles ? (
            /* As tall as its lines, a wrapped title included, as Figma draws it, up to about eight lines before it scrolls. `rows` is the floor
               where a browser can't size a field to its content. */
            <Textarea
              readOnly
              rows={Math.min(Math.max(avTitles.length, 1), 8)}
              className="field-sizing-content max-h-56"
              value={avTitles.join('\n')}
            />
          ) : (
            <Input readOnly fullWidth value={avTitle ?? ''} />
          )}
        </Field>
      </div>
    </Modal>
  );
}
ConfirmDeleteAVModal.displayName = 'ConfirmDeleteAVModal';
