export { Modal, ModalCancel, ModalConfirm } from './Modal';
export type { ModalProps } from './Modal';
/* A layer of the app's own that stays usable above an open dialog (the toast stack is one): see docs/modal.md. */
export { aboveModal, ABOVE_MODAL_ATTRIBUTE } from '../../lib/layers';
