/**
 * A layer that stays usable above an open dialog.
 *
 * When a `Modal` opens it makes every other child of `<body>` inert, so nothing
 * behind it can be clicked, focused or read out. A child of `<body>` that carries
 * this attribute is left alone. The toast stack (`ToastProvider`) is one: a toast
 * raised while a dialog stays open (a blocked Confirm's "Assignee unavailable") is
 * drawn above the dialog's scrim, so it has to work there too. Inert, a click on
 * its ✕ would fall through to the backdrop and close the dialog.
 *
 * Only a layer that sits above the backdrop (`z-60`) should carry it: anything
 * else marked this way stays clickable *under* the scrim, behind the dialog.
 */
export const ABOVE_MODAL_ATTRIBUTE = 'data-vcp-above-modal';

/** The attribute as props, to spread on the layer's root element. */
export const aboveModal = { [ABOVE_MODAL_ATTRIBUTE]: '' } as const;
