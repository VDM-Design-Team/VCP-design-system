import type { ConfirmDeleteAVModalProps } from './ConfirmDeleteAVModal';

/**
 * The words of **Delete permanently**, written once: spread the result into `ConfirmDeleteAVModal`. For one AV (its page's ⋮) or several (the bulk
 * bar in Deleted Values). Figma's `Confirm_Delete_AV_Popup`, Type=Delete Permanently (AV VCP-14510).
 *
 * ```tsx
 * <ConfirmDeleteAVModal {...permanentDeletion({ avs, dropped, removes })} open={open} onClose={close} onConfirm={remove} loading={busy} />
 * ```
 */
export interface PermanentDeletionOptions {
  /** Every AV that will go, "VCP-14102 [VCP] Export the Task Log Trail as a CSV file". What is deleted is exactly what is listed. */
  avs: readonly string[];
  /**
   * The references of the AVs that left the list while the dialog was open: someone restored or deleted them. Take them out of `avs`; the notice
   * says so before anything is deleted.
   */
  dropped?: readonly string[];
  /**
   * What goes with the AV, as a sentence: "Its comments and files are removed too." **Only what Development has confirmed.** Left out, the
   * dialog says no more than that it can't be undone.
   */
  removes?: string;
}

/* "VCP-1", "VCP-1 and VCP-2", "VCP-1, VCP-2 and VCP-3". */
const listed = (refs: readonly string[]) => (refs.length < 2 ? refs.join('') : `${refs.slice(0, -1).join(', ')} and ${refs[refs.length - 1]}`);

export const permanentDeletion = ({
  avs,
  dropped = [],
  removes,
}: PermanentDeletionOptions): Pick<ConfirmDeleteAVModalProps, 'title' | 'description' | 'confirmLabel' | 'avTitles' | 'notice'> => ({
  title: avs.length === 1 ? 'Delete permanently?' : `Delete ${avs.length} Added Values permanently?`,
  description: removes ? `This can’t be undone. ${removes}` : 'This can’t be undone.',
  confirmLabel: 'Delete permanently',
  avTitles: avs,
  notice:
    dropped.length > 0
      ? {
          tone: 'warning',
          title: dropped.length === 1 ? '1 Added Value was taken off this list' : `${dropped.length} Added Values were taken off this list`,
          children: `${listed(dropped)} ${dropped.length === 1 ? 'is' : 'are'} no longer in Deleted Values. Nothing has been deleted yet.`,
        }
      : undefined,
});
