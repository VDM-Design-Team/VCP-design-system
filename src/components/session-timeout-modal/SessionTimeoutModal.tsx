import * as React from 'react';
import { Modal, ModalCancel, ModalConfirm } from '../modal';

/**
 * SessionTimeoutModal — the popup someone sees before and after they are logged out for inactivity (AV VCP-14292, Figma
 * `Session_Timeout_Popup`). Four states:
 *
 * - `warning`: "You’re about to be logged out", with the minutes left (`minutesLeft`) or "soon". Log out, Stay logged in.
 * - `logged-out`: "You’ve been logged out". Log in again.
 * - `error-try-again` (optional): Stay logged in didn't work, and trying again can help. Close, Try again.
 * - `error-log-in` (optional): Stay logged in didn't work, and trying again can't help. Log in again.
 *
 * It holds no timer and logs nobody out: the app says which state to show and how many minutes are left, and the
 * popup reports which button was pressed. There is no ✕ and a click outside does nothing. Escape is Stay logged in on
 * the warning and Close on the try-again error; on the two log-in states it does nothing, since there is nothing to go
 * back to.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type SessionTimeoutState = 'warning' | 'logged-out' | 'error-try-again' | 'error-log-in';

export interface SessionTimeoutModalProps {
  open: boolean;
  /** What to show. The app decides; the popup changes nothing by itself. */
  state: SessionTimeoutState;
  /**
   * For `warning`: the whole minutes left, when the app can count down. 2 or more: "in 5 minutes"; 1: "in 1 minute";
   * 0: "in less than a minute". Left out: "soon", which never changes. Use the minutes only if the app really counts down.
   */
  minutesLeft?: number;
  /** Stay logged in (`warning`), and Escape there. */
  onStayLoggedIn?: () => void;
  /** Log out (`warning`). */
  onLogOut?: () => void;
  /** Log in again (`logged-out`, `error-log-in`). */
  onLogIn?: () => void;
  /** Try again (`error-try-again`). */
  onTryAgain?: () => void;
  /** Close (`error-try-again`), and Escape there. */
  onClose?: () => void;
  /** Stay logged in or Try again is in flight: it spins, and nothing closes the popup until it is done. */
  loading?: boolean;
}

/** The time left, as the warning says it. */
export function sessionTimeLeft(minutesLeft: number | undefined): string {
  if (minutesLeft == null) return 'soon';
  if (minutesLeft < 1) return 'less than a minute';
  if (minutesLeft === 1) return '1 minute';
  return `${Math.floor(minutesLeft)} minutes`;
}

const TITLES: Record<SessionTimeoutState, string> = {
  warning: 'You’re about to be logged out',
  'logged-out': 'You’ve been logged out',
  'error-try-again': 'Couldn’t stay logged in',
  'error-log-in': 'Couldn’t stay logged in',
};

export function SessionTimeoutModal({
  open,
  state,
  minutesLeft,
  onStayLoggedIn,
  onLogOut,
  onLogIn,
  onTryAgain,
  onClose,
  loading,
}: SessionTimeoutModalProps) {
  const messageId = React.useId();
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const timeLeft = sessionTimeLeft(minutesLeft);
  const isError = state === 'error-try-again' || state === 'error-log-in';

  /* What Escape does: the way back where there is one, nothing where there isn't. Never while loading (Modal's busy). */
  const escape = state === 'warning' ? onStayLoggedIn : state === 'error-try-again' ? onClose : undefined;

  /* A new state while open: its buttons replace the old ones, so focus would drop. Put it on the panel on purpose,
     from outside it first, so a screen reader reads the new title and message, as it did when the popup opened. */
  const previous = React.useRef({ open, state });
  React.useEffect(() => {
    const was = previous.current;
    previous.current = { open, state };
    if (!open || !was.open || was.state === state) return;
    const panel = panelRef.current;
    if (!panel) return;
    if (document.activeElement === panel) panel.blur();
    panel.focus();
  }, [open, state]);

  /* The countdown is not read every minute: only once, when one minute is left. */
  const [lastMinute, setLastMinute] = React.useState('');
  const previousMinutes = React.useRef(minutesLeft);
  React.useEffect(() => {
    const was = previousMinutes.current;
    previousMinutes.current = minutesLeft;
    if (open && state === 'warning' && minutesLeft === 1 && was !== 1 && was != null) {
      setLastMinute(`You’ll be logged out in 1 minute due to inactivity.`);
    } else if (!open || state !== 'warning' || minutesLeft !== 1) {
      setLastMinute('');
    }
  }, [open, state, minutesLeft]);

  const message =
    state === 'warning' ? (
      <>
        You’ll be logged out {minutesLeft == null ? '' : 'in '}
        <strong className="font-semibold">{timeLeft}</strong> due to inactivity.
      </>
    ) : state === 'logged-out' ? (
      'You were logged out due to inactivity. Log in again to keep working.'
    ) : state === 'error-try-again' ? (
      'You’ll be logged out soon. Check your connection, then try again.'
    ) : (
      'Log in again to keep working.'
    );

  const footer =
    state === 'warning' ? (
      <>
        <ModalCancel onClick={onLogOut}>Log out</ModalCancel>
        <ModalConfirm loading={loading} onClick={onStayLoggedIn}>
          Stay logged in
        </ModalConfirm>
      </>
    ) : state === 'error-try-again' ? (
      <>
        <ModalCancel onClick={onClose}>Close</ModalCancel>
        <ModalConfirm loading={loading} onClick={onTryAgain}>
          Try again
        </ModalConfirm>
      </>
    ) : (
      <ModalConfirm onClick={onLogIn}>Log in again</ModalConfirm>
    );

  return (
    <Modal
      ref={panelRef}
      open={open}
      onClose={() => escape?.()}
      title={TITLES[state]}
      aria-describedby={messageId}
      role="alertdialog"
      size="md"
      showClose={false}
      dismissible={false}
      busy={loading}
      footer={footer}
    >
      <p
        id={messageId}
        className={
          isError
            ? 'text-body-sm-regular text-accent-critical-outline-content-default'
            : 'text-body-sm-regular text-text-primary'
        }
      >
        {message}
      </p>
      <p className="sr-only" aria-live="assertive" aria-atomic="true">
        {lastMinute}
      </p>
    </Modal>
  );
}

SessionTimeoutModal.displayName = 'SessionTimeoutModal';
