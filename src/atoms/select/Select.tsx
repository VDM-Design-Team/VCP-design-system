import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * Select — a choice from a fixed list, on the native `<select>`. Native on
 * purpose: the popup, keyboard model, type-ahead, and mobile pickers come from
 * the platform, correct on every device, for free. When the list needs search,
 * that is `SearchSelect`, which pays the custom-listbox tax.
 *
 * The shell is `Input`'s, class for class: the same `stroke.strong` border,
 * `focus-within` ring, `invalid` treatment, disabled surface, and the same
 * `sm`/`md` = 32/40 heights. Sits beside an Input in a form and nothing
 * betrays which is which until it opens. The export's `small`/`large` size
 * names became `sm`/`md` to match every other component.
 *
 * The field reads like `SearchSelect`'s: the placeholder is `text.subtle` in regular
 * weight, and a chosen value is `text.primary` in medium. A native select shows its
 * placeholder as the selected option, so the grey is `:has(option[data-placeholder]:checked)`
 * on the select itself — pure CSS, no props. It keys on the *placeholder option*, never on
 * an empty `value`: a real "All suppliers" option with `value=""` is a choice, and reads as one.
 * A disabled select is quieter still: the disabled colour wins over the placeholder grey. The open list is the platform's and
 * stays that way (see docs/select.md); only the option colours are set, so the
 * popup follows the theme where the browser lets it.
 *
 * `error` puts a message under the select in the critical colour, as
 * `SearchSelect` does. Inside a `Field`, let the `Field` carry the message.
 * `warning` is the same in the warning colour, with an amber edge: the value is
 * allowed but worth a second look. An error wins over it.
 *
 * The caret is the system's own glyph, not the export's data-URI SVG — a
 * pointer-events-none sibling, so clicks land on the control beneath it.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
const shell = cva(
  [
    'relative inline-flex items-center',
    'rounded-md border bg-surface-elevated transition-colors',
    'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-stroke-focused',
    /* Scoped to the <select>, not `has-[:disabled]` — a disabled placeholder
       <option> would match the bare form and grey the whole shell. */
    'has-[select:disabled]:cursor-not-allowed has-[select:disabled]:bg-surface-neutral-subtle has-[select:disabled]:border-stroke-subtle',
  ],
  {
    variants: {
      size: {
        /* 32 tall — dense tables and toolbars only. ds-lint-ignore */
        sm: 'h-8',
        /* 36 tall — a toolbar's controls beside a small Button (36) and a medium SegmentedControl (36): the dashboard's header row. ds-lint-ignore */
        compact: 'h-9',
        /* 40 tall — the default, meets the minimum target size. ds-lint-ignore */
        md: 'h-10',
      },
      invalid: {
        true: 'border-accent-critical-outline-border-default',
        false: '',
      },
      /* A `warning`: the amber edge holds through focus, as an error's red does. Set from `warning`, never a prop. */
      caution: { true: '', false: '' },
      edge: { strong: '', neutral: '' },
      fullWidth: { true: 'flex w-full', false: '' },
    },
    compoundVariants: [
      { invalid: false, caution: true, className: 'border-accent-warning-outline-border-default' },
      { invalid: false, caution: false, className: 'focus-within:border-stroke-focused' },
      { invalid: false, caution: false, edge: 'strong', className: 'border-stroke-strong' },
      { invalid: false, caution: false, edge: 'neutral', className: 'border-neutral-outline-border-default' },
    ],
    defaultVariants: { size: 'md', invalid: false, caution: false, fullWidth: false, edge: 'strong' },
  },
);

const control = cva(
  [
    'min-w-0 flex-1 appearance-none font-sans',
    'border-0 bg-transparent outline-none',
    'cursor-pointer text-text-primary',
    /* Nothing chosen yet: the hidden placeholder option is the selected one, so it reads as
       a placeholder — subtle and regular, like SearchSelect's. Keyed on the placeholder option itself
       (`data-placeholder`), not on an empty value, and only while enabled, so the disabled colour wins. */
    "enabled:has-[option[data-placeholder]:checked]:text-text-subtle",
    'disabled:cursor-not-allowed disabled:text-text-disabled',
    /* The popup is the platform's; where the browser honours it, give the options the tokens. A disabled option
       reads as one there too, or it would look as pickable as the rest. */
    '[&_option]:bg-surface-elevated [&_option]:text-text-primary [&_option:disabled]:text-text-disabled [&_optgroup]:text-text-tertiary',
    /* Room for the caret on the right. */
    'py-0 pl-3 pr-9',
  ],
  {
    variants: {
      size: { sm: '', compact: '', md: '' },
      /* A value is medium and the placeholder regular (SearchSelect's pairing) — or, for a filter, regular throughout. */
      emphasis: { medium: '', regular: '' },
    },
    compoundVariants: [
      {
        size: 'sm',
        emphasis: 'medium',
        className: 'text-caption-md-medium has-[option[data-placeholder]:checked]:text-caption-md-regular',
      },
      {
        size: 'md',
        emphasis: 'medium',
        className: 'text-body-sm-medium has-[option[data-placeholder]:checked]:text-body-sm-regular',
      },
      {
        size: 'compact',
        emphasis: 'medium',
        className: 'text-body-sm-medium has-[option[data-placeholder]:checked]:text-body-sm-regular',
      },
      { size: 'sm', emphasis: 'regular', className: 'text-caption-md-regular' },
      { size: 'compact', emphasis: 'regular', className: 'text-body-sm-regular' },
      { size: 'md', emphasis: 'regular', className: 'text-body-sm-regular' },
    ],
    defaultVariants: { size: 'md', emphasis: 'medium' },
  },
);

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'size'>,
    Omit<VariantProps<typeof shell>, 'caution'> {
  /** Strings are shorthand for `{ value, label }`. Ignored when `children` given. */
  options?: ReadonlyArray<string | SelectOption>;
  /** Fires with the chosen value. */
  onChange?: (value: string) => void;
  /**
   * Shown while nothing is chosen — a disabled, hidden `<option value="">`,
   * so it cannot be re-picked once a real choice is made. For a genuine
   * "no selection" choice, add an explicit option ("All suppliers") instead.
   */
  placeholder?: string;
  /** Critical border + `aria-invalid`. Always pair with a visible error message (or use `error`). */
  invalid?: boolean;
  /**
   * The resting edge: `strong` (default, `stroke.strong`, 3:1) or `neutral` (`neutral.outline.border.default`, lighter, about 2.6:1 on white). `neutral` is a deliberate
   * exception for a toolbar of filters, where many outlined fields together read as noise; an error, a warning and focus still win over it. Use it only where the field is identified by more than its edge.
   */
  edge?: 'strong' | 'neutral';
  /**
   * An error message under the select, in the critical colour. Implies `invalid` and is
   * announced with the select (`aria-describedby`). Inside a `Field`, use the `Field`'s `error`
   * instead, not both.
   */
  error?: React.ReactNode;
  /**
   * A caution under the select, in the warning colour, with an amber edge: the value is allowed but worth a second look
   * ("Handoff Flows is off in Quality Assurance…"). Announced with the select (`aria-describedby`). `error` wins if both are set.
   * While a message can come and go, pass `null` rather than leaving the prop out, so the select keeps focus when it changes.
   */
  warning?: React.ReactNode;
  /** Escape hatch for `<optgroup>` — replaces `options` when given. */
  children?: React.ReactNode;
  /**
   * The weight of a chosen value: `medium` (the default — a chosen value reads heavier than the placeholder) or
   * `regular`, which a **filter** uses so a row of filters sits quietly. The placeholder is regular either way.
   */
  emphasis?: 'regular' | 'medium';
  /** Merged onto the shell, not the inner `<select>`. */
  className?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      size,
      emphasis,
      invalid,
      edge,
      error,
      warning,
      fullWidth,
      options = [],
      onChange,
      placeholder,
      disabled,
      defaultValue,
      children,
      ...props
    },
    ref,
  ) => {
    const errorId = React.useId();
    /* Invalid by the prop, by an `error`, or by the `aria-invalid` a `Field` with an error puts on its control. */
    const isInvalid = !!invalid || !!error || props['aria-invalid'] === true || props['aria-invalid'] === 'true';
    /* An error wins over a warning: one message under the field, never two. */
    const isWarning = !isInvalid && !!warning;
    const message = error ? error : isWarning ? warning : undefined;
    /* Keep a describedby a `Field` already set, and add the message's. */
    const describedBy =
      [props['aria-describedby'], message ? errorId : undefined].filter(Boolean).join(' ') || undefined;

    const field = (
      <div className={cn(shell({ size, invalid: isInvalid, caution: isWarning, fullWidth, edge }), className)}>
        <select
          ref={ref}
          disabled={disabled}
          aria-invalid={isInvalid || undefined}
          onChange={(e) => onChange?.(e.target.value)}
          /* An uncontrolled select with a placeholder starts on it. */
          defaultValue={
            defaultValue ?? (placeholder && props.value === undefined ? '' : undefined)
          }
          className={control({ size, emphasis })}
          {...props}
          aria-describedby={describedBy}
        >
          {placeholder && (
            <option value="" disabled hidden data-placeholder>
              {placeholder}
            </option>
          )}
          {children ??
            options.map((raw) => {
              const o = typeof raw === 'string' ? { value: raw, label: raw } : raw;
              return (
                <option key={o.value} value={o.value} disabled={o.disabled}>
                  {o.label}
                </option>
              );
            })}
        </select>
        {/* Decorative, and transparent to the pointer — clicks fall through to
            the select. text.tertiary matches Input's adornments. */}
        <Icon
          name="caret-down"
          size="sm"
          aria-hidden="true"
          className="pointer-events-none absolute right-3 text-text-tertiary"
        />
      </div>
    );

    /* The wrapper exists only for a caller that passes `error` or `warning`, so the DOM is unchanged otherwise. A caller
       whose message comes and goes passes `null` meanwhile: the wrapper stays, so the <select> is never rebuilt and never
       loses focus when its message appears or clears. */
    if (error === undefined && warning === undefined) return field;
    return (
      /* A column stretches its children, so the wrapper hugs the field unless the field is full width:
         a select sized to its content must not jump to its container's width when an error appears. */
      <div className={cn(fullWidth ? 'flex w-full flex-col' : 'inline-flex flex-col')}>
        {field}
        {error ? (
          <p id={errorId} role="alert" className="mt-1.5 text-caption-md-medium text-accent-critical-outline-content-default">
            {error}
          </p>
        ) : (
          isWarning && (
            <p id={errorId} className="mt-1.5 text-caption-md-medium text-accent-warning-outline-content-default">
              {warning}
            </p>
          )
        )}
      </div>
    );
  },
);
Select.displayName = 'Select';
