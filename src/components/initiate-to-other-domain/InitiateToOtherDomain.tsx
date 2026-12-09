import * as React from 'react';
import { cn } from '../../lib/cn';
import { Checkbox } from '../../atoms/checkbox';
import { DomainStatusTag, type DomainStatus } from '../domain-status-tag';

/**
 * InitiateToOtherDomain — the card on an Added Value that offers to initiate it into
 * the other domains: "Initiate to other Domains", then one checkbox for each,
 * "Initiate to Development assignment". Several can be ticked. Read off the Figma
 * `Duplicate_To_Other_Domain` set (called "Duplicate" there, and here until November 2026),
 * whose six variants are the same card for each domain, leaving that domain out.
 *
 * Which domains there are is the caller's. The component draws the options it is
 * given and never lists the current domain; there is no domain vocabulary here for
 * the six Figma variants to be a prop of. The sentence is the design's and is not a
 * prop: each option's `name` fills "Initiate to {name} assignment".
 *
 * A group of checkboxes is a `fieldset`, and the title is its `legend`, so a screen
 * reader says "Initiate to other Domains, group" before the first option. The set of
 * chosen values works both ways: pass `value` (+ `onChange`), or leave it uncontrolled. `onChange`
 * also says which option just changed, because ticking one usually opens a section for that domain.
 *
 * **`disabled`** is for an Added Value that came from another domain and is edited in the
 * second: the card is still there, nothing can be ticked, and a line under the title says why
 * (`disabledReason`). The line is the group's description, so a screen reader hears it too.
 *
 * **An inactive domain stays listed** (`status: 'inactive'`): its box can't be ticked, and `DomainStatusTag` says
 * "Inactive" beside it, so it is not mistaken for one that is simply off (decided 8 Dec 2026, Figma 12d). Copies sent
 * before it was deactivated are not this card's: they wait in that domain until it is active again.
 *
 * The rows are tighter in Figma (16 apart) than `Checkbox`'s 40 minimum touch target allows,
 * so they sit edge to edge: each option is a full-height target and there is no gap between.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface InitiateDomainOption {
  /** What `onChange` reports for it. */
  value: string;
  /** The domain's name as it reads in the sentence — "Product". */
  name: string;
  disabled?: boolean;
  /**
   * The domain's status. `inactive` (it was deactivated) can't be ticked and says "Inactive" beside its name. Leave it out
   * for an active domain.
   */
  status?: DomainStatus;
}

export interface InitiateToOtherDomainProps
  extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'onChange' | 'value' | 'defaultValue' | 'title'> {
  /** The domains it can be initiated to — not including the one it is already in. */
  options: readonly InitiateDomainOption[];
  /** Controlled: the values ticked. */
  value?: readonly string[];
  /** Uncontrolled: which are ticked to begin with. */
  defaultValue?: readonly string[];
  /**
   * Fires on every tick or untick, with every ticked value (in the order of `options`) and the
   * one that just changed. Ticking a domain usually opens a section for it: read `change.checked`
   * to open or close that section, or derive it from `value`.
   */
  onChange?: (value: string[], change: { value: string; checked: boolean }) => void;
  /** The card's title. Defaults to "Initiate to other Domains". */
  title?: React.ReactNode;
  /** The line under the title of a `disabled` card, saying why nothing can be ticked. Has a default; only drawn when the card is disabled. */
  disabledReason?: React.ReactNode;
}

const DISABLED_REASON = "This Added Value came from another domain, so it can't be initiated to others from here.";

export const InitiateToOtherDomain = React.forwardRef<HTMLFieldSetElement, InitiateToOtherDomainProps>(
  (
    {
      className,
      options,
      value,
      defaultValue = [],
      onChange,
      title = 'Initiate to other Domains',
      disabled,
      disabledReason = DISABLED_REASON,
      'aria-describedby': describedBy,
      ...props
    },
    ref,
  ) => {
    const [inner, setInner] = React.useState<readonly string[]>(defaultValue);
    const chosen = value ?? inner;
    const reasonId = React.useId();
    const showReason = Boolean(disabled && disabledReason);

    const toggle = (domain: string, on: boolean) => {
      const next = options
        .map((o) => o.value)
        .filter((v) => (v === domain ? on : chosen.includes(v)));
      if (value === undefined) setInner(next);
      onChange?.(next, { value: domain, checked: on });
    };

    return (
      <fieldset
        ref={ref}
        disabled={disabled}
        aria-describedby={[describedBy, showReason && reasonId].filter(Boolean).join(' ') || undefined}
        className={cn(
          'm-0 flex min-w-0 flex-col gap-3 rounded-md border-0 bg-surface-elevated p-4 font-sans',
          className,
        )}
        {...props}
      >
        <legend className="float-left w-full p-0 text-title-sm-semibold text-text-primary">{title}</legend>
        {showReason && (
          <p id={reasonId} className="clear-both m-0 text-body-sm-regular text-text-secondary">
            {disabledReason}
          </p>
        )}
        <div className="clear-both flex flex-col">
          {options.map((option) => {
            const sentence = `Initiate to ${option.name} assignment`;
            const inactive = option.status === 'inactive';
            return (
              <Checkbox
                key={option.value}
                checked={chosen.includes(option.value)}
                disabled={option.disabled || inactive}
                onChange={(on) => toggle(option.value, on)}
                /* The tag is part of the label, so the box is named "Initiate to Product assignment Inactive". */
                label={
                  inactive ? (
                    <span className="inline-flex items-center gap-2">
                      {sentence}
                      <DomainStatusTag status="inactive" />
                    </span>
                  ) : (
                    sentence
                  )
                }
              />
            );
          })}
        </div>
      </fieldset>
    );
  },
);
InitiateToOtherDomain.displayName = 'InitiateToOtherDomain';
