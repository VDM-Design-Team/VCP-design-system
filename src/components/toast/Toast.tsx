import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';
import { Icon, type IconName } from '../../atoms/icon';
import { IconButton } from '../../atoms/icon-button';

/** The four accent families a Toast can speak in, named as the `accent.*` token families are. */
export type ToastTone = 'info' | 'success' | 'warning' | 'critical';

/**
 * How long a Toast waits before it dismisses itself, when nobody says otherwise.
 *
 * The floor everyone quotes is five seconds; this adds a second on top because
 * VCP toasts routinely carry a sentence rather than a word. The timer only ever
 * starts when the user is not looking at the toast — see the pause rules below.
 */
export const DEFAULT_TOAST_DURATION = 6000;

/**
 * The shortest time a Toast that carries an action may wait before it dismisses itself.
 *
 * An action on a timer is only usable if there is time to reach it, so a toast with an action never
 * times out on the default or on any shorter `duration`; it stays until it is dismissed. A caller
 * that wants the "Undo" snackbar pattern (the design's: it goes after 15 seconds, or when dismissed)
 * passes `duration={MIN_ACTION_TOAST_DURATION}` or more, and the usual pause, extend and dismiss
 * controls still apply. See docs/toast.md, "Undo".
 */
export const MIN_ACTION_TOAST_DURATION = 15000;

/**
 * Tone → glyph. Four different *shapes*, not four colours of the same shape:
 * a screenshot in greyscale, or a user with a colour vision deficiency, still
 * tells an error from a confirmation. See docs/toast.md, "Tone is never colour
 * alone".
 */
const TONE_ICON: Record<ToastTone, IconName> = {
  info: 'info-fill',
  success: 'check-circle-fill',
  warning: 'warning-circle-fill',
  critical: 'warning-fill',
};

/**
 * Tone → the one place colour carries the tone: the glyph and the timer bar.
 * The card itself is neutral, as Figma draws it. `outline.border.default` is
 * the accent's own bright colour, so it reads as the tone without a tint.
 */
const TONE_COLOUR: Record<ToastTone, string> = {
  info: 'text-accent-info-outline-border-default',
  success: 'text-accent-success-outline-border-default',
  warning: 'text-accent-warning-outline-border-default',
  critical: 'text-accent-critical-outline-border-default',
};

/**
 * Tone → the word a screen reader hears before the message. The glyph is given
 * this as its accessible name, so the tone survives into the announcement:
 * "Error, Deploy failed, …". Override with `toneLabel` to localise.
 */
const TONE_LABEL: Record<ToastTone, string> = {
  info: 'Information',
  success: 'Success',
  warning: 'Warning',
  critical: 'Error',
};

/**
 * Toast — a transient message that appears, says one thing, and goes away.
 *
 * A Toast interrupts nothing. It does not take focus, it does not block the
 * page, and the user is never required to deal with it. If the user *must* deal
 * with it, it is a Modal; if it needs to stay put until a condition clears, it
 * is a `Banner`. docs/toast.md has the table.
 *
 * ## This component carries no live region, on purpose
 *
 * A toast that is inserted into the page with `role="status"` already on it is
 * the single most common bug in this component's category: assistive tech
 * watches live regions it *already knows about*, so a region that arrives at the
 * same moment as its content is usually announced late or not at all.
 *
 * So the role does not live here. It lives on `ToastViewport`, which is mounted
 * with the app and is empty until a toast arrives. There is nothing on this
 * element for a caller to get wrong, because there is nothing here to set.
 * Render toasts through `ToastProvider` / `useToast()` and it is handled.
 *
 * ## Auto-dismiss and WCAG 2.2.1
 *
 * Content that disappears on a timer fails 2.2.1 unless the user can pause,
 * extend or dismiss it. This component does all three: `onDismiss` gives a real
 * control, the timer pauses whenever the pointer is over the toast, whenever
 * focus is inside it, and whenever the tab is in the background, and it resumes
 * from where it stopped rather than restarting. A Toast that carries an action
 * only times out when it is given at least `MIN_ACTION_TOAST_DURATION` (15s);
 * with less, it never auto-dismisses — a control the user cannot reach in time
 * is not a control.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
const toast = cva([
  /* The viewport is `pointer-events-none` so it never eats a click on the
     page underneath; the toast itself puts them back so it can be hovered,
     which is what pauses the timer. */
  'pointer-events-auto',
  /* `relative` + clipping so the timer bar can sit flush on the bottom edge
     and follow the rounded corner. It hugs its content up to `max-w-sm`, and fills the
     width on a phone. */
  'relative flex w-fit max-w-sm gap-2 overflow-hidden max-sm:w-full max-sm:max-w-none',
  /* A neutral card, as Figma draws it: the tone is the glyph and the bar, not
     a tint. Radius, padding and gaps are the Banner's. shape.radius.md,
     borderWidth.default. ds-lint-ignore */
  'rounded-md border border-stroke-subtle bg-surface-elevated p-4',
  /* shape.shadow.menu — the toast floats over the page; the Banner does not.
     Figma stacks two softer shadows that no token matches; this is the
     closest, and the lift is what separates it from a Banner. */
  'shadow-menu',
  'font-sans text-text-secondary',
]);

/** Whether a node would draw anything: not absent, not `false`, not a blank string. */
const hasContent = (node: React.ReactNode): boolean =>
  node !== undefined &&
  node !== null &&
  node !== false &&
  !(typeof node === 'string' && node.trim() === '');

export interface ToastProps
  /* Native `title` is a tooltip string; ours is the rendered headline. */
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Which accent family the toast speaks in. */
  tone?: ToastTone;
  /** The headline. One short clause — "Deploy failed", not a paragraph. */
  title?: React.ReactNode;
  /** Supporting detail under the title. Optional, and usually unnecessary. */
  children?: React.ReactNode;
  /**
   * Overrides the word the tone glyph is announced as ("Error", "Success", …).
   * Set it to localise; do not set it to an empty string — the tone would then
   * be carried by colour alone.
   */
  toneLabel?: string;
  /**
   * Shows the tone glyph. Defaults to `true`. Off, the toast keeps its words, its
   * timer bar and its controls, and the tone word ("Information: ") is announced
   * from visually hidden text, so assistive tech does not lose it. The card is
   * neutral, so without the glyph the tone is no longer *seen*: use it for an
   * `info` toast whose tone is not the message (a pointer, a reminder), never for
   * `warning` or `critical`.
   */
  showIcon?: boolean;
  /**
   * Label for a single inline action. **A Toast with an action does not
   * auto-dismiss** unless `duration` is at least `MIN_ACTION_TOAST_DURATION`
   * (15 seconds): an action the user has to catch before it vanishes is not usable,
   * and racing a short timer fails WCAG 2.2.1. For an "Undo" that goes after a while,
   * pass `duration={MIN_ACTION_TOAST_DURATION}`.
   */
  actionLabel?: string;
  /** Fired when the action is pressed. Ignored without `actionLabel`. */
  onAction?: () => void;
  /**
   * Renders the dismiss control and fires when it is pressed — and when the
   * auto-dismiss timer runs out. Without it there is no way to close the toast,
   * so `duration` does nothing either.
   */
  onDismiss?: () => void;
  /**
   * Accessible name for the dismiss control. Defaults to `Dismiss: <title>`
   * when `title` is a plain string, and to `Dismiss notification` otherwise.
   */
  dismissLabel?: string;
  /**
   * Milliseconds before the toast dismisses itself, or `null` for never.
   * **Defaults to `null` here** — a bare `<Toast>` never starts a timer you did
   * not ask for. `useToast()` supplies `DEFAULT_TOAST_DURATION` instead.
   *
   * The timer pauses on hover, on focus within, and while the tab is hidden,
   * and resumes with the time that was left rather than starting over.
   */
  duration?: number | null;
  /**
   * Called whenever the timer pauses or resumes. Instrumentation only — the
   * pause happens with or without it. Handy for tests and for the story that
   * demonstrates 2.2.1.
   */
  onPauseChange?: (paused: boolean) => void;
}

export const Toast = React.forwardRef<HTMLDivElement, ToastProps>(function Toast(
  {
    className,
    tone = 'info',
    title,
    children,
    toneLabel,
    showIcon = true,
    actionLabel,
    onAction,
    onDismiss,
    dismissLabel,
    duration = null,
    onPauseChange,
    onPointerEnter,
    onPointerLeave,
    onFocus,
    onBlur,
    ...props
  },
  ref,
) {
  const hasAction = Boolean(actionLabel?.trim());
  const hasTitle = hasContent(title);
  const hasMessage = hasContent(children);

  /* With a title and a message the rows stack and the controls line up with the
     first line (`items-start`, as the design draws it). With only one of them
     there is one line of text, and the controls are taller than it — a 40
     dismiss target on a 20 line — so top-aligning left the title at the top and
     the X visibly lower. Centre the row instead. */
  const hasBothLines = hasTitle && hasMessage;

  /* A toast the user is asked to act on must wait for them. A short `duration`
     beside an action is a mistake, and the safe reading of it is "keep it on
     screen". Only a duration of at least `MIN_ACTION_TOAST_DURATION` is taken as
     meant: the "Undo" that goes after 15 seconds, still pausable and dismissible. */
  const timed =
    typeof duration === 'number' &&
    duration > 0 &&
    Boolean(onDismiss) &&
    (!hasAction || duration >= MIN_ACTION_TOAST_DURATION);

  const [hovered, setHovered] = React.useState(false);
  const [focusWithin, setFocusWithin] = React.useState(false);
  const [backgrounded, setBackgrounded] = React.useState(false);
  const paused = hovered || focusWithin || backgrounded;

  /* A timer that keeps counting in a tab the user cannot see is a toast that
     was never really shown. Pause with the page. */
  React.useEffect(() => {
    if (!timed) return;
    const sync = () => setBackgrounded(document.visibilityState !== 'visible');
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [timed]);

  /* Read through a ref so a caller's inline arrow function does not restart the
     countdown on every render. */
  const dismissRef = React.useRef(onDismiss);
  React.useEffect(() => {
    dismissRef.current = onDismiss;
  });

  const pauseChangeRef = React.useRef(onPauseChange);
  React.useEffect(() => {
    pauseChangeRef.current = onPauseChange;
  });
  React.useEffect(() => {
    pauseChangeRef.current?.(paused);
  }, [paused]);

  /* What is left of the countdown. Pausing banks it; resuming spends the rest,
     so hovering extends the toast instead of restarting it. */
  const remainingRef = React.useRef(0);
  React.useEffect(() => {
    remainingRef.current = typeof duration === 'number' ? duration : 0;
  }, [duration]);

  React.useEffect(() => {
    if (!timed || paused) return;
    const startedAt = Date.now();
    const id = window.setTimeout(() => dismissRef.current?.(), remainingRef.current);
    return () => {
      window.clearTimeout(id);
      remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAt));
    };
  }, [timed, paused]);

  /* The timer bar the Figma toast draws (design audit, 3 Sep 2026): the same
     countdown, made visible. Driven by a CSS transition rather than React
     state so it stays smooth without a render per frame — pausing freezes it
     at its current width, resuming spends whatever the timer banked.

     Deliberately NOT `ProgressBar`: that atom is a semantic meter with
     `role="progressbar"` and a value to announce. This is decoration for a
     countdown the toast already communicates, so it is `aria-hidden` and has
     no value at all. */
  const barRef = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const bar = barRef.current;
    if (!bar || !timed) return;
    if (paused) {
      const own = bar.getBoundingClientRect().width;
      const track = bar.parentElement?.getBoundingClientRect().width || 1;
      bar.style.transition = 'none';
      bar.style.transform = `scaleX(${track > 0 ? own / track : 0})`;
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      bar.style.transition = `transform ${remainingRef.current}ms linear`;
      bar.style.transform = 'scaleX(0)';
    });
    return () => window.cancelAnimationFrame(frame);
  }, [timed, paused]);

  const resolvedDismissLabel =
    dismissLabel ?? (typeof title === 'string' ? `Dismiss: ${title}` : 'Dismiss notification');

  return (
    <div
      ref={ref}
      className={cn(toast(), hasBothLines ? 'items-start' : 'items-center', className)}
      /* Deliberately no `role`, no `aria-live`, no `tabIndex`. The live region
         is `ToastViewport`, which was already in the DOM when this arrived, and
         focus stays exactly where the user put it. */
      data-tone={tone}
      /* Observable pause state — the stories and the browser check read this. */
      data-paused={timed ? String(paused) : undefined}
      data-duration={timed ? String(duration) : undefined}
      {...props}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        setHovered(true);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        setHovered(false);
      }}
      /* React's onFocus/onBlur are focusin/focusout — they fire for descendants,
         which is what we want: a keyboard user tabbing into the dismiss button
         holds the timer for as long as they are in here. */
      onFocus={(event) => {
        onFocus?.(event);
        setFocusWithin(true);
      }}
      onBlur={(event) => {
        onBlur?.(event);
        setFocusWithin(false);
      }}
    >
      {/* Named, not decorative: this glyph is the only thing carrying the tone,
          so the tone has to survive into the announcement as a word. */}
      {showIcon && (
        <Icon
          name={TONE_ICON[tone]}
          size="md"
          label={toneLabel ?? TONE_LABEL[tone]}
          className={cn('shrink-0', TONE_COLOUR[tone])}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Without the glyph, its name moves here so the tone is still announced (as Banner does). */}
        {!showIcon && <span className="sr-only">{toneLabel ?? TONE_LABEL[tone]}: </span>}
        {hasTitle && <p className="text-body-sm-semibold text-text-primary">{title}</p>}
        {hasMessage && <div className="text-body-sm-medium">{children}</div>}
      </div>

      {hasAction && (
        /* Top-aligned and pulled back 2, exactly as the Banner's is, so the two
           components line up on the first row. */
        /* `ml-2` on top of the row's `gap-2`: the action sits 16 from the text, not 8, so the
           button does not crowd the message. Only this gap; glyph / text and action / close stay 8. */
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="-my-0.5 ml-2 shrink-0"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}

      {onDismiss && (
        /* The Banner's size and placement: `md`, 40 square, pulled into the
           padding so the card stays compact and the glyph sits where the design
           puts it. Neutral, unlike the Banner's tonal one, because this card is
           white, not tinted — and dismissing is not an action to invite. */
        <IconButton
          icon="x"
          label={resolvedDismissLabel}
          size="md"
          className={cn(
            '-my-1 -mr-1 shrink-0',
            'text-text-primary hover:text-text-primary',
            'hover:bg-surface-neutral-faint active:bg-surface-neutral-subtle',
          )}
          onClick={onDismiss}
        />
      )}

      {timed && (
        /* 4 tall, flush to the bottom edge, in the tone's solid colour, and
           shrinking from the right as the time runs out. */
        <span
          aria-hidden="true"
          className={cn('absolute inset-x-0 bottom-0 h-1 overflow-hidden', TONE_COLOUR[tone])}
        >
          <span ref={barRef} className="block h-full origin-left bg-current" />
        </span>
      )}
    </div>
  );
});
