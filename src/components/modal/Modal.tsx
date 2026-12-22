import * as React from 'react';
import { createPortal } from 'react-dom';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { ABOVE_MODAL_ATTRIBUTE } from '../../lib/layers';
import { Button } from '../../atoms/button';
import { IconButton } from '../../atoms/icon-button';

/**
 * Modal — a centred dialog over a dimmed backdrop.
 *
 * The visual part of this component is the easy half. The half that matters is
 * the focus contract, because a dialog that gets it wrong either traps a
 * keyboard user with no way out or strands them behind the backdrop with no way
 * in. The contract is spelled out in full in `docs/modal.md`; in short:
 *
 *   open   → remember what had focus, move focus into the panel, make everything
 *            behind it inert, lock the page scroll without shifting the layout
 *   while  → Tab and Shift+Tab cycle inside the panel and never leave it
 *   close  → Escape always works (a popup open inside takes the first one), the
 *            background comes back, and focus returns to whatever opened the
 *            dialog
 *
 * It renders through a portal to `document.body`, so no ancestor's
 * `overflow: hidden` can clip it and the backdrop always covers the viewport.
 * Nothing touches `document` during render, so it is safe to import on a server.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
const backdrop = cva(
  [
    /* Covers the viewport from the portal, above every page-level surface. */
    'fixed inset-0 z-50',
    'grid place-items-center',
    /* surface.overlay — the system's own scrim. It flips in dark for free. */
    'bg-surface-overlay',
  ],
  {
    variants: {
      /* A `full` panel takes the whole viewport, so there is no margin to the edge. */
      full: { true: '', false: 'p-6' },
    },
    defaultVariants: { full: false },
  },
);

const panel = cva(
  [
    'relative flex w-full flex-col',
    /* The panel never exceeds its grid area, and the body scrolls inside it. */
    'max-h-full min-h-0 overflow-hidden',
    'rounded-md bg-surface-elevated shadow-modal',
    /* The panel owns its body colour so it reads correctly in dark on its own. */
    'font-sans text-text-secondary',
    /* Focus lands here programmatically, never by Tab, so a ring would be noise
       on a container the user cannot navigate to. Every control inside keeps its
       own `focus-visible` ring. */
    'focus:outline-none',
  ],
  {
    variants: {
      /* Widths on Tailwind's numeric spacing scale: 384 / 512 / 640 / 800 / 1360. */
      size: {
        sm: 'max-w-96',
        md: 'max-w-128',
        lg: 'max-w-160',
        xl: 'max-w-200',
        /* Figma's widest dialog, `View_Cycles_Modal` (1360): a year laid out as a grid of months. Only for a body that is itself a wide grid. */
        '2xl': 'max-w-340',
        /* The whole viewport: a viewer that is the page while it is open. No corners, no shadow. */
        full: 'h-full max-w-none rounded-none shadow-none',
      },
    },
    defaultVariants: { size: 'md' },
  },
);

/* The gap to the body is one fixed value, split so it survives scrolling: the
   header's share (below) and 4 as the body's own top padding. Padding inside a
   scrolling box scrolls away, and long content then slid up to the header's edge
   and ran hard against the caption; the header's share stays put.
   The header's share is 8 under a title alone (12 in all) and **16 when there is a
   caption** (20 in all): a caption is a line of its own, and 8 left it close
   against whatever came next. */
const header = cva('flex shrink-0 items-start gap-3 px-6 pt-5', {
  variants: {
    /* With no heading text the close button is the only child, so it hugs the
       right edge rather than sitting alone on the left. */
    hasText: { true: '', false: 'justify-end' },
    hasCaption: { true: 'pb-4', false: 'pb-2' },
  },
  defaultVariants: { hasText: true, hasCaption: false },
});

/** Whether a node would draw anything: not absent, not `false`, not a blank string. */
const hasContent = (node: React.ReactNode): boolean =>
  node !== undefined &&
  node !== null &&
  node !== false &&
  !(typeof node === 'string' && node.trim() === '');

/* ------------------------------------------------------------------ */
/* Scroll lock                                                         */
/* ------------------------------------------------------------------ */

/**
 * Module-level, and counted. Two dialogs opening in sequence (or a second one
 * opening while the first is still unmounting, which React does routinely in
 * StrictMode) must not leak the lock: the original inline styles are captured
 * on the 0 → 1 transition and restored only on the 1 → 0 one.
 */
let lockCount = 0;
let savedBodyStyle: { overflow: string; paddingRight: string } | null = null;

function lockScroll() {
  lockCount += 1;
  if (lockCount > 1) return;

  const body = document.body;
  savedBodyStyle = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };

  /* Hiding the scrollbar reclaims its width and everything on the page jumps
     left. Give the width straight back as padding so the layout does not move. */
  const gutter = window.innerWidth - document.documentElement.clientWidth;
  const current = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;

  body.style.overflow = 'hidden';
  if (gutter > 0) body.style.paddingRight = `${current + gutter}px`;
}

function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount > 0 || !savedBodyStyle) return;

  document.body.style.overflow = savedBodyStyle.overflow;
  document.body.style.paddingRight = savedBodyStyle.paddingRight;
  savedBodyStyle = null;
}

/* ------------------------------------------------------------------ */
/* Background inertness                                                */
/* ------------------------------------------------------------------ */

/** Marks a node this dialog hid, so an inner dialog does not un-hide it. */
const INERT_MARK = 'data-vcp-modal-inert';

/** Nodes that carry no content and are pointless to hide. */
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE', 'NOSCRIPT']);

/**
 * Makes everything behind the dialog inert to pointer, keyboard and assistive
 * tech, and returns the undo.
 *
 * `inert` is the right tool: per spec an inert subtree is removed from the
 * accessibility tree *and* from the focus order, so one attribute covers both.
 * `aria-hidden` alone would leave the background tabbable, and combining the two
 * trips axe's `aria-hidden-focus` rule the moment the background contains a
 * focusable element — which it always does, because the trigger is out there.
 * Where `inert` is unsupported we fall back to `aria-hidden` and lean on the
 * focus trap to keep the keyboard in.
 */
function hideBackground(portalEl: HTMLElement): () => void {
  const supportsInert = 'inert' in HTMLElement.prototype;
  const changed: { el: HTMLElement; hadInert: boolean; ariaHidden: string | null }[] = [];

  for (const node of Array.from(document.body.children)) {
    if (!(node instanceof HTMLElement)) continue;
    /* Never hide our own portal, and never touch what an outer dialog owns. */
    if (node === portalEl || node.hasAttribute(INERT_MARK)) continue;
    /* A layer drawn above the backdrop (the toast stack) stays usable: inert, a
       click on a toast's ✕ would fall through to the backdrop and close us. */
    if (node.hasAttribute(ABOVE_MODAL_ATTRIBUTE)) continue;
    if (SKIP_TAGS.has(node.tagName)) continue;

    changed.push({
      el: node,
      hadInert: node.hasAttribute('inert'),
      ariaHidden: node.getAttribute('aria-hidden'),
    });

    node.setAttribute(INERT_MARK, '');
    if (supportsInert) node.setAttribute('inert', '');
    else node.setAttribute('aria-hidden', 'true');
  }

  return () => {
    for (const { el, hadInert, ariaHidden } of changed) {
      el.removeAttribute(INERT_MARK);
      if (!hadInert) el.removeAttribute('inert');
      if (ariaHidden === null) el.removeAttribute('aria-hidden');
      else el.setAttribute('aria-hidden', ariaHidden);
    }
  };
}

/* ------------------------------------------------------------------ */
/* Which dialog owns the keyboard                                      */
/* ------------------------------------------------------------------ */

/**
 * Every open dialog, innermost last. **Only the last one answers the
 * keyboard.**
 *
 * Every dialog binds its keyboard listeners to the same nodes (`document` for
 * Tab, `window` for Escape), so with two dialogs open the outer one's listener
 * — registered first — runs first, and before this stack it answered for
 * both. Escape closed the *outer* dialog and left the inner one orphaned over a
 * page that was no longer inert; Tab died on the outer trap's `preventDefault`,
 * because its own panel is inert by then so it found nothing to focus and
 * blocked the event for everyone. A dialog that opens a dialog is exactly what
 * the review flow draws, so this is not hypothetical.
 */
const openPanels: HTMLElement[] = [];

/* ------------------------------------------------------------------ */
/* Focus trap                                                          */
/* ------------------------------------------------------------------ */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button',
  'input',
  'select',
  'textarea',
  'iframe',
  'object',
  'embed',
  'summary',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(',');

/**
 * Where focus goes back to when a dialog opened with nothing focused — a popup
 * that opens by itself on page load, so there is no trigger. The page's `h1`
 * inside `main` (`PageTitle`'s, which takes `tabIndex={-1}` for this), so a
 * screen reader user lands on the page's name rather than back at the top of
 * the document. `null` on a page without one: focus then stays where it was.
 */
function pageHeading(): HTMLElement | null {
  return document.querySelector<HTMLElement>('main h1');
}

/**
 * The panel's tabbable elements, in document order, computed fresh on every Tab
 * so content that appears while the dialog is open is trapped too.
 */
function getFocusable(root: HTMLElement): HTMLElement[] {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => {
      if (el.hasAttribute('inert') || el.closest('[inert]')) return false;
      if (el.getAttribute('aria-hidden') === 'true') return false;
      if ((el as HTMLInputElement).disabled) return false;
      if (el.hidden || el.tabIndex < 0) return false;
      /* Zero boxes are display:none, visibility:hidden or type="hidden". */
      return el.getClientRects().length > 0;
    },
  );

  /* A radio group is one stop, not one stop per radio: only the checked radio
     is tabbable, or the first when none is. Getting this wrong makes the wrap
     fire on the wrong element. */
  const seenGroups = new Set<string>();
  return candidates.filter((el) => {
    if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name) return true;
    if (seenGroups.has(el.name)) return false;

    const scope: ParentNode = el.form ?? root;
    const group = Array.from(
      scope.querySelectorAll<HTMLInputElement>(
        `input[type="radio"][name="${CSS.escape(el.name)}"]`,
      ),
    );
    const tabbable = group.find((radio) => radio.checked) ?? group[0];
    if (el !== tabbable) return false;

    seenGroups.add(el.name);
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

/* What a footer button needs from the dialog around it: its tone (to pick its colour), how to close it, whether the dialog
   is saving (`busy`, which locks Cancel), and a way for the answer to say it is loading (which makes the dialog busy). */
const ModalFooterContext = React.createContext<{
  tone: 'default' | 'critical';
  onClose: () => void;
  busy: boolean;
  reportConfirmLoading: (loading: boolean) => void;
} | null>(null);

type ModalButtonProps = Omit<React.ComponentProps<typeof Button>, 'variant' | 'size'>;

/**
 * **Cancel** in a dialog's footer. It picks its own look from the dialog's `tone`: `secondary` in the default tone, the grey `neutral` in the `critical` one (a blue-outlined Cancel beside a red answer is two
 * competing colours), always at the footer's size (`md`, 40 high). It calls the dialog's `onClose` unless given its own `onClick`. Use it in a hand-built `footer`, so nobody has to remember the colour or the size.
 * While the dialog is saving (`busy`) it is disabled, unless given its own `disabled`.
 */
export const ModalCancel = React.forwardRef<HTMLButtonElement, ModalButtonProps>(function ModalCancel({ children = 'Cancel', type = 'button', onClick, disabled, ...props }, ref) {
  const dialog = React.useContext(ModalFooterContext);
  return (
    <Button
      ref={ref}
      variant={dialog?.tone === 'critical' ? 'neutral' : 'secondary'}
      size="md"
      type={type}
      onClick={onClick ?? dialog?.onClose}
      disabled={disabled ?? (dialog?.busy || undefined)}
      {...props}
    >
      {children}
    </Button>
  );
});

/**
 * The **answer** in a dialog's footer: `primary` in the default tone, the red `critical-primary` in the `critical` one, always at the footer's size (`md`). Takes a button's own props (`type`, `form`, `loading`, `disabled`,
 * `onClick`). Use it in a hand-built `footer`, so the colour follows the dialog's `tone` and nobody has to remember it.
 * While it is `loading` the dialog is busy: nothing closes it until the save finishes (see `Modal`'s `busy`).
 */
export const ModalConfirm = React.forwardRef<HTMLButtonElement, ModalButtonProps>(function ModalConfirm({ type = 'button', ...props }, ref) {
  const dialog = React.useContext(ModalFooterContext);
  const report = dialog?.reportConfirmLoading;
  const saving = Boolean(props.loading) && !props.disabled;
  React.useEffect(() => {
    if (!report) return;
    report(saving);
    return () => report(false);
  }, [report, saving]);
  return <Button ref={ref} variant={dialog?.tone === 'critical' ? 'critical-primary' : 'primary'} size="md" type={type} {...props} />;
});

interface ModalBaseProps
  extends Omit<
      React.HTMLAttributes<HTMLDivElement>,
      /* `title` is our rendered heading, not the native tooltip string.
         `role`, `aria-modal` and the two naming attributes are the dialog's
         identity; the naming pair comes back below as a checked union so it
         cannot be half-set. */
      'title' | 'role' | 'aria-modal' | 'aria-label' | 'aria-labelledby'
    >,
    VariantProps<typeof panel> {
  /** Whether the dialog is rendered. Nothing is portalled while `false`. */
  open: boolean;
  /**
   * Asked to close. Fires on Escape, on the close button, and on a backdrop
   * click when `dismissible`. The dialog never closes itself — you own `open`.
   */
  onClose: () => void;
  /**
   * Sub-heading under the title. Wired to `aria-describedby`. Leave it out and
   * nothing renders for it: an empty string or `false` counts as left out, so no
   * empty element holds space.
   */
  description?: React.ReactNode;
  /**
   * Right-aligned action row at the bottom. Usually two `Button`s. Left out (or
   * `false`, or an empty string), no footer renders and the body takes its own
   * bottom padding.
   */
  footer?: React.ReactNode;
  /**
   * The standard action row, so a dialog doesn't hand-build it: Cancel (calls
   * `onClose`) and the one answer. In the default tone they are `secondary` +
   * `primary`; in the `critical` tone they swap to `neutral` + `critical-primary`.
   * Ignored when `footer` is set — that is the slot for anything else.
   */
  actions?: ModalActions;
  /**
   * `critical` is for a dialog whose answer destroys something. It swaps the
   * `actions` buttons to their critical pair (grey Cancel, red answer) and
   * defaults the dialog to `role="alertdialog"`, no ✕ and no backdrop dismissal,
   * so a stray click cannot confirm or cancel by accident. Each default can
   * still be overridden. Escape always closes, except while the dialog is `busy`.
   */
  tone?: 'default' | 'critical';
  /**
   * The dialog is saving: **nothing closes it** until it is done. Escape, ✕, a
   * backdrop click and `ModalCancel` all stand down, so a save cannot be
   * abandoned halfway with its result landing on a closed dialog. On by itself
   * while the footer's `ModalConfirm` (or `actions.confirm`) is `loading`; set it
   * yourself when the saving button is a plain `Button`, and `false` to opt out.
   */
  busy?: boolean;
  /**
   * `alertdialog` for a destructive confirmation the user must answer. It makes
   * screen readers announce the description immediately, so give one.
   */
  role?: 'dialog' | 'alertdialog';
  /** A stray click on the backdrop closes it. Set `false` for confirmations. */
  dismissible?: boolean;
  /** Renders the icon-only close button in the header. */
  showClose?: boolean;
  /** Accessible name for the close button. */
  closeLabel?: string;
  /** Where focus goes on open. Defaults to the panel — see `docs/modal.md`. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /**
   * Where focus goes on close. Defaults to whatever had it when it opened, or,
   * when nothing had (it opened by itself, on page load), the page's heading.
   */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  /** Merged onto the scrolling body wrapper. The escape hatch for body layout. */
  bodyClassName?: string;
  children?: React.ReactNode;
}

/**
 * A dialog must have an accessible name, and this is the single most common
 * failure in the category. The type system makes it unskippable — there are
 * exactly three ways, and no unnamed Modal:
 *
 * 1. **`title`** — the usual one. `Modal` renders the heading and points at it.
 * 2. **`aria-labelledby`** — for a dialog that renders its own heading in the
 *    body, which is what an alert layout does: a centred glyph, question and
 *    consequence, with no header band. The name is then literally the visible
 *    heading, so the two cannot drift.
 * 3. **`aria-label`** — last resort, for a dialog with no visible heading at
 *    all, like an image preview.
 */
export interface ModalActions {
  /** Cancel's label. */
  cancelLabel?: string;
  /** The answer: the primary (or, in the critical tone, red) button. */
  confirm: {
    label: string;
    onClick?: () => void;
    type?: 'button' | 'submit';
    /** The `id` of a `<form>` to submit, when the form is in the body. */
    form?: string;
    loading?: boolean;
    disabled?: boolean;
  };
}

type ModalNameProps =
  | { title: React.ReactNode; 'aria-label'?: string; 'aria-labelledby'?: string }
  | { title?: undefined; 'aria-label': string; 'aria-labelledby'?: string }
  | { title?: undefined; 'aria-label'?: string; 'aria-labelledby': string };

export type ModalProps = ModalBaseProps & ModalNameProps;

export const Modal = React.forwardRef<HTMLDivElement, ModalProps>(function Modal(
  {
    className,
    bodyClassName,
    open,
    onClose,
    title,
    description,
    footer,
    actions,
    tone = 'default',
    size,
    role = tone === 'critical' ? 'alertdialog' : 'dialog',
    dismissible = tone !== 'critical',
    showClose = tone !== 'critical',
    busy: busyProp,
    closeLabel = 'Close',
    initialFocusRef,
    returnFocusRef,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': describedBy,
    children,
    ...props
  },
  ref,
) {
  /* The standard action row, unless the caller brought their own footer. It is the same two buttons a hand-built footer uses (`ModalCancel`, `ModalConfirm`), so the colours and size are decided in one place. */
  const footerContent =
    footer ??
    (actions && (
      <>
        <ModalCancel>{actions.cancelLabel ?? 'Cancel'}</ModalCancel>
        <ModalConfirm type={actions.confirm.type} form={actions.confirm.form} loading={actions.confirm.loading} disabled={actions.confirm.disabled} onClick={actions.confirm.onClick}>
          {actions.confirm.label}
        </ModalConfirm>
      </>
    ));

  /* Saving: the caller's `busy` wins; otherwise the footer's answer says so by loading. */
  const [confirmLoading, setConfirmLoading] = React.useState(false);
  const busy = busyProp ?? confirmLoading;

  /* SSR-safe: `document` is never read during render, only after mount. */
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  /* Every hook runs before the `open` early-return, so the order is stable. */
  const generatedId = React.useId();
  const titleId = `${generatedId}-title`;
  const descriptionId = `${generatedId}-description`;

  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const portalRef = React.useRef<HTMLDivElement | null>(null);
  const bodyRef = React.useRef<HTMLDivElement | null>(null);
  /* A scrolling region has to be operable from the keyboard (WCAG 2.1.1). When
     the body overflows it becomes a tab stop so it can be scrolled with the
     arrow keys; when it does not, it stays out of the tab order rather than
     adding a stop that does nothing. */
  const [scrollable, setScrollable] = React.useState(false);
  /* Tracks whether the pointer went *down* on the backdrop, so a drag that
     starts inside the panel and ends outside it does not close the dialog. */
  const pointerDownOnBackdrop = React.useRef(false);

  /* The open/close effect must not re-run when a caller passes a fresh arrow
     function each render, so the live values are read through a ref that is
     refreshed before that effect runs. */
  const latest = React.useRef({ onClose, initialFocusRef, returnFocusRef, busy });
  React.useEffect(() => {
    latest.current = { onClose, initialFocusRef, returnFocusRef, busy };
  });

  React.useEffect(() => {
    if (!open || !mounted) return;
    const bodyEl = bodyRef.current;
    if (!bodyEl) return;

    const measure = () => setScrollable(bodyEl.scrollHeight > bodyEl.clientHeight + 1);
    measure();

    /* The box changes when the viewport does; the content changes on its own. */
    const observer = new ResizeObserver(measure);
    observer.observe(bodyEl);
    for (const child of Array.from(bodyEl.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [open, mounted, children]);

  React.useEffect(() => {
    if (!open || !mounted) return;
    const panelEl = panelRef.current;
    const portalEl = portalRef.current;
    if (!panelEl || !portalEl) return;

    /* 1. Remember the trigger before anything can steal focus from it. When
       nothing had focus (a popup that opened by itself, on page load), the
       page's heading stands in for it, so closing never drops focus on <body>. */
    const active = document.activeElement;
    const trigger =
      latest.current.returnFocusRef?.current ??
      (active instanceof HTMLElement && active !== document.body ? active : pageHeading());

    /* 2. Everything behind goes inert — including an outer dialog's portal,
       which is what dims and disables it — and the page stops scrolling. */
    const restoreBackground = hideBackground(portalEl);
    lockScroll();
    openPanels.push(panelEl);

    /* 3. Focus moves in. The panel itself by default — see docs/modal.md. */
    (latest.current.initialFocusRef?.current ?? panelEl).focus({ preventScroll: true });

    /* 4. The trap. On `document`, in the capture phase, so it still works if
       focus somehow ends up outside the panel — a listener bound to the panel
       would simply never fire in that case, which is the exact moment a trap is
       supposed to earn its keep. */
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      /* An outer dialog stands down while an inner one is open. */
      if (openPanels[openPanels.length - 1] !== panelEl) return;
      if (event.key !== 'Tab') return;

      const items = getFocusable(panelEl);
      const current = document.activeElement;

      /* Nothing to tab to: keep focus on the panel rather than let it escape. */
      if (items.length === 0) {
        event.preventDefault();
        panelEl.focus({ preventScroll: true });
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      const inside = current instanceof Node && panelEl.contains(current);

      if (event.shiftKey) {
        /* Backwards off the front — or from the panel, whose "previous" is
           outside — wraps to the last. */
        if (!inside || current === first || current === panelEl) {
          event.preventDefault();
          last.focus();
        }
      } else if (!inside || current === last) {
        /* Forwards off the end wraps to the first. Forwards *from the panel*
           is left alone: the browser already lands on the first element. */
        event.preventDefault();
        first.focus();
      }
    };

    /* 5. Escape — the opposite of the trap: on `window`, in the bubble phase,
       the last stop an event makes. Everything inside the dialog hears the key
       first, so an open popup (a select panel, a suggestion list, a Popover)
       closes itself and calls `preventDefault()`, and the dialog stays. Only an
       Escape that nothing inside used closes it. See "Escape and the popups
       inside" in docs/modal.md. */
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (openPanels[openPanels.length - 1] !== panelEl) return;
      event.preventDefault();
      /* Saving: the Escape is used up (nothing behind hears it) but the dialog stays. */
      if (latest.current.busy) return;
      latest.current.onClose();
    };

    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keydown', onEscape);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keydown', onEscape);
      const index = openPanels.indexOf(panelEl);
      if (index !== -1) openPanels.splice(index, 1);
      unlockScroll();
      /* Background comes back before focus does, so the trigger is focusable
         again by the time we reach for it. */
      restoreBackground();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [open, mounted]);

  if (!open || !mounted) return null;

  /* Content that is absent, `false`, or an empty string renders nothing — no
     empty heading, caption or footer holding space. */
  const hasTitle = hasContent(title);
  const hasDescription = hasContent(description);
  const hasHeaderText = hasTitle || hasDescription;

  return createPortal(
    <div
      ref={portalRef}
      className={backdrop({ full: size === 'full' })}
      onPointerDown={(event) => {
        pointerDownOnBackdrop.current = event.target === event.currentTarget;
      }}
      onMouseDown={(event) => {
        /* Saving: a click on the backdrop leaves focus where it is (on the button that is saving) rather than blurring it. */
        if (busy && event.target === event.currentTarget) event.preventDefault();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || !pointerDownOnBackdrop.current) return;
        pointerDownOnBackdrop.current = false;
        if (busy) return;
        if (dismissible) onClose();
        /* Not dismissible: the click blurred whatever had focus, so put it
           back inside rather than leave the user parked on <body>. */
        else panelRef.current?.focus({ preventScroll: true });
      }}
    >
      <div
        {...props}
        ref={(node) => {
          panelRef.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        role={role}
        aria-modal="true"
        /* The rendered heading wins; then a heading the caller rendered;
           then the last-resort string. Exactly one is ever set. */
        aria-labelledby={hasTitle ? titleId : ariaLabelledby}
        aria-label={hasTitle || ariaLabelledby ? undefined : ariaLabel}
        aria-describedby={
          [hasDescription ? descriptionId : null, describedBy].filter(Boolean).join(' ') ||
          undefined
        }
        tabIndex={-1}
        className={cn(panel({ size }), className)}
      >
        {(hasHeaderText || showClose) && (
          <header className={header({ hasText: hasHeaderText, hasCaption: hasDescription })}>
            {hasHeaderText && (
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                {hasTitle && (
                  <h2 id={titleId} className="text-title-md-semibold text-text-primary">
                    {title}
                  </h2>
                )}
                {hasDescription && (
                  <p id={descriptionId} className="text-caption-md-medium text-text-tertiary">
                    {description}
                  </p>
                )}
              </div>
            )}
            {showClose && (
              <IconButton
                icon="x"
                label={closeLabel}
                variant="tertiary"
                className={cn(
                  /* Pulled back into the header's padding so the 40 target sits
                     optically level with the title without inflating the header. */
                  '-mt-2 -mr-2',
                  /* Neutral rather than the ghost variant's brand blue:
                     dismissing is not an action to invite, and a blue X competed
                     with the footer's primary button for the eye. `text.primary`
                     flips to white in dark for free. Recolouring the close
                     button through `className` is what `Toast` and `Banner`
                     already do to tone theirs. */
                  'text-text-primary hover:text-text-primary',
                  'hover:bg-surface-neutral-faint active:bg-surface-neutral-subtle',
                )}
                /* Saving: the ✕ is out of action until it is done. */
                disabled={busy}
                onClick={onClose}
              />
            )}
          </header>
        )}

        <div
          ref={bodyRef}
          /* Only a tab stop while it actually scrolls — see `scrollable`. */
          tabIndex={scrollable ? 0 : undefined}
          className={cn(
            /* `relative`: a hidden input (a checkbox, a radio, a switch — all `sr-only`, so `position: absolute`)
               takes this as its containing block and scrolls with the body. Without it the dialog panel is the
               containing block, the input stays where it first sat while the body scrolls, and focusing it
               scrolls the *panel* — the footer rides up the dialog and the form is cut off. */
            'relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-6',
            /* The gap under the header is split: the header's own share (8, or 16 under
               a caption) stays put while the body scrolls, and this 4 scrolls away and
               doubles as room for a focus ring at the very top. Content scrolls out
               below the header's text instead of against it. 20 when there is no
               header at all. */
            hasHeaderText || showClose ? 'pt-1' : 'pt-5',
            /* The footer owns the gap above the actions, but the body keeps 4 of
               its own: a focus ring is a 2-wide outline offset by 2, so it reaches 4
               outside the last control, and the scroll box would clip it at the
               padding edge. The footer's top padding is 4 shorter to compensate,
               so the visible gap stays 20. */
            hasContent(footerContent) ? 'pb-1' : 'pb-5',
            'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stroke-focused',
            bodyClassName,
          )}
        >
          {children}
        </div>

        {/* No surface and no divider: the dialog is one uninterrupted sheet,
            and whitespace is what sets the actions apart from the content —
            the same way the header is separated from the body. The padding is
            symmetric, and it is the footer's own, so the gap above the buttons
            is the same 20 whether the body scrolls or not. */}
        {hasContent(footerContent) && (
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-3 px-6 pt-4 pb-5">
            <ModalFooterContext.Provider value={{ tone, onClose, busy, reportConfirmLoading: setConfirmLoading }}>{footerContent}</ModalFooterContext.Provider>
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
});
