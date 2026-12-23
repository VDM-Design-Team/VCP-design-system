import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

/**
 * Checkbox — a real `<input type="checkbox">` wearing a token-styled box.
 *
 * The input is visually hidden with `sr-only` (never `display:none`), so it stays
 * keyboard-focusable and screen-reader-native. The visible box is a *sibling* of
 * the input and every state — checked, mixed, hover, pressed, disabled, focus —
 * is driven from the input through `peer-*` / `group-*` selectors. That means the
 * browser, not React, owns the state, so uncontrolled usage and native form reset
 * both behave correctly.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
const checkboxRoot = cva(
  [
    'group inline-flex items-start gap-2',
    'font-sans text-body-sm-regular',
    'cursor-pointer select-none',
    'has-disabled:cursor-not-allowed',
    /* `aria-disabled`: looks disabled and can't be ticked, but stays in the tab order, for a box whose reason is in a tooltip. The
       pointer passes through to the tooltip's trigger around it, as `Button`'s does. */
    'has-aria-disabled:pointer-events-none',
  ],
  {
    variants: {
      fullWidth: { true: 'flex w-full', false: '' },
      /* Padding around the box brings the target to the 40 minimum from
         CLAUDE.md: 12 around a 16 box, 10 around a 20 one. */
      size: { sm: 'p-3', md: 'p-2.5' },
    },
    defaultVariants: { fullWidth: false, size: 'sm' },
  },
);

const checkboxBox = cva(
  [
    'flex shrink-0 items-center justify-center',
    /* shape.radius.xs — GDL's `radius-2` variable. Applies in every state,
       checked included: there's no separate checked-state radius rule. */
    'rounded-xs border border-stroke-strong',
    'bg-surface-base text-action-primary-content-default',
    'transition-colors',
    /* The focus ring lives here because the real input is visually hidden. */
    'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-stroke-focused',
    /* Selected and mixed share one fill — only the glyph differs. */
    'peer-checked:border-action-primary-surface-default peer-checked:bg-action-primary-surface-default',
    'peer-indeterminate:border-action-primary-surface-default peer-indeterminate:bg-action-primary-surface-default',
    /* Hover / pressed, only while the input is enabled. */
    'peer-enabled:group-hover:border-stroke-brand-strong',
    'peer-checked:peer-enabled:group-hover:border-action-primary-surface-hover peer-checked:peer-enabled:group-hover:bg-action-primary-surface-hover',
    'peer-indeterminate:peer-enabled:group-hover:border-action-primary-surface-hover peer-indeterminate:peer-enabled:group-hover:bg-action-primary-surface-hover',
    'peer-checked:peer-enabled:group-active:border-action-primary-surface-pressed peer-checked:peer-enabled:group-active:bg-action-primary-surface-pressed',
    'peer-indeterminate:peer-enabled:group-active:border-action-primary-surface-pressed peer-indeterminate:peer-enabled:group-active:bg-action-primary-surface-pressed',
    /* Disabled. The two-variant rules outrank the single-variant ones above. */
    'peer-disabled:border-stroke-subtle peer-disabled:bg-surface-neutral-faint',
    'peer-disabled:peer-checked:border-action-primary-surface-disabled peer-disabled:peer-checked:bg-action-primary-surface-disabled',
    'peer-disabled:peer-indeterminate:border-action-primary-surface-disabled peer-disabled:peer-indeterminate:bg-action-primary-surface-disabled',
    'peer-aria-disabled:border-stroke-subtle peer-aria-disabled:bg-surface-neutral-faint',
  ],
  {
    variants: {
      /* The box: 16 (`sm`) or 20 (`md`), the two sizes Figma ships. */
      size: { sm: 'size-4', md: 'size-5' },
      hasLabel: { true: '', false: '' },
    },
    compoundVariants: [
      /* Nudges a 16 box onto the optical centre of a 20-high first line; a 20 box
         already fills it. */
      { size: 'sm', hasLabel: true, class: 'mt-0.5' },
    ],
    defaultVariants: { size: 'sm', hasLabel: false },
  },
);

const checkboxLabel = cva(['text-text-secondary', 'peer-disabled:text-text-disabled', 'peer-aria-disabled:text-text-disabled']);

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'type' | 'size'>,
    VariantProps<typeof checkboxRoot> {
  /** Clickable text beside the box. Omit it only when you also pass `aria-label`. */
  label?: React.ReactNode;
  /**
   * Mixed state — the parent row of a partially selected group.
   * Set as a DOM property on the input and mirrored to `aria-checked="mixed"`.
   */
  indeterminate?: boolean;
  /** Fires with the new checked value. Omit for uncontrolled use. */
  onChange?: (checked: boolean) => void;
}

/** `indeterminate` must be written before paint, but must not warn during SSR. */
const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, indeterminate = false, fullWidth, size = 'sm', onChange, onClick, ...props }, ref) => {
    /* Looks and acts disabled but keeps focus, so a tooltip can say why (`aria-disabled`; `disabled` takes it out of the tab order). */
    const ariaDisabled = props['aria-disabled'] === true || props['aria-disabled'] === 'true';
    const inputRef = React.useRef<HTMLInputElement>(null);
    React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement, []);

    /* `indeterminate` is a DOM property, not an attribute — it can only be set here. */
    useIsomorphicLayoutEffect(() => {
      if (inputRef.current) inputRef.current.indeterminate = indeterminate;
    }, [indeterminate, props.checked, props.defaultChecked]);

    return (
      <label className={cn(checkboxRoot({ fullWidth, size }), className)}>
        <input
          ref={inputRef}
          type="checkbox"
          className="peer sr-only"
          aria-checked={indeterminate ? 'mixed' : undefined}
          onChange={(event) => onChange?.(event.target.checked)}
          {...props}
          onClick={(event) => {
            /* A click or Space on an `aria-disabled` box changes nothing. */
            if (ariaDisabled) event.preventDefault();
            onClick?.(event);
          }}
        />
        <span aria-hidden="true" className={checkboxBox({ size, hasLabel: label != null })}>
          {indeterminate ? <MixedGlyph size={size ?? 'sm'} /> : <CheckGlyph size={size ?? 'sm'} />}
        </span>
        {label != null && <span className={checkboxLabel()}>{label}</span>}
      </label>
    );
  },
);
Checkbox.displayName = 'Checkbox';

function CheckGlyph({ size, always }: { size: 'sm' | 'md'; always?: boolean }) {
  return (
    <svg
      className={cn(always ? 'block' : 'hidden group-has-checked:block', size === 'md' ? 'size-3.5' : 'size-3')}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.5 6.25 4.75 8.5 9.5 3.75"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MixedGlyph({ size }: { size: 'sm' | 'md' }) {
  return (
    <svg className={size === 'md' ? 'size-3.5' : 'size-3'} viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path d="M3 6h6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </svg>
  );
}

export interface CheckboxMarkProps {
  checked?: boolean;
  /** Mixed: some of what it stands for is ticked (`SearchSelect`'s Select all). Wins over `checked`. */
  indeterminate?: boolean;
  disabled?: boolean;
  /** 16 (`sm`, default) or 20 (`md`), as `Checkbox`. */
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * CheckboxMark — the checkbox's box and tick with no input behind it, for a row
 * that is itself the control (`SearchSelect`'s options when `multiple`: the
 * row is an `option`, its state is `aria-selected`, and an `<input>` inside one
 * would be invalid). Decorative: `aria-hidden`, no focus, no hover or pressed
 * states of its own — the row owns those.
 *
 * Same box, tokens and tick as `Checkbox`. The classes are Checkbox's own, written
 * without the `peer-` states an input drives (Tailwind needs them spelled out), so
 * they are kept in step by the `Mark` story's test, which compares the two in every
 * state and both themes. Change one, change the other.
 */
export function CheckboxMark({ checked, indeterminate, disabled, size = 'sm', className }: CheckboxMarkProps) {
  /* Selected and mixed share one fill, as in `Checkbox`: only the glyph differs. */
  const filled = checked || indeterminate;
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-xs border text-action-primary-content-default',
        size === 'md' ? 'size-5' : 'size-4',
        filled
          ? 'border-action-primary-surface-default bg-action-primary-surface-default'
          : 'border-stroke-strong bg-surface-base',
        disabled &&
          (filled
            ? 'border-action-primary-surface-disabled bg-action-primary-surface-disabled'
            : 'border-stroke-subtle bg-surface-neutral-faint'),
        className,
      )}
    >
      {indeterminate ? <MixedGlyph size={size} /> : checked && <CheckGlyph size={size} always />}
    </span>
  );
}
