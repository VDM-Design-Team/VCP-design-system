import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';
import { Icon, type IconName } from '../../atoms/icon';

/**
 * DomainAddressPreview — under a new domain's name, the address the name makes: **read-only, never typed**, with whether it can
 * be had. Built for "Add a new Domain" (`TagManagementModal`), to Figma's `_Domain_Address_Preview` (VCP Pages - Flows → Domain
 * Page, "Domain settings · VCP v2", designed 3 Dec 2026; V2 Domains AV VCP-14294, audit brief SA-D14).
 *
 * Six states, all the page's to set (it makes the address and checks it; this only shows the answer):
 *
 * - **`empty`** — no name yet: "Type a name to see its address".
 * - **`checking`** — "Checking the address…". Typing again goes back to Checking, **never an old result**.
 * - **`available`** — "Available", in green.
 * - **`taken`** — "Product already has this address. Choose another name." (`takenBy`), in red.
 * - **`invalid`** — the name can't make an address: "—" for the address, and the rule (`invalidReason`), in red. Only the rules
 *   really enforced: the text waits on how domains are provisioned.
 * - **`failed`** — the check didn't answer: "The address couldn't be checked." and **Try again** (`onRetry`).
 *
 * Under all of them one line says what the address is: "Made from the name as you type it. It can't be edited, and it stays the
 * same if the domain is renamed later."
 *
 * **It never blocks Submit.** The dialog's Submit stays on and checks again; a taken or invalid address comes back as this state.
 *
 * It is not a field: there is nothing to type, so it is a label, the address as text, and a polite live region for the state, so
 * Checking → Available is heard without moving focus.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type DomainAddressState = 'empty' | 'checking' | 'available' | 'taken' | 'invalid' | 'failed';

export interface DomainAddressPreviewProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Where the check stands. */
  state: DomainAddressState;
  /** The address the name makes: "design-ops.valuechainplus.com". Not shown for `empty` and `invalid`. */
  address?: string;
  /** `taken`: the domain that already has the address, "Product". */
  takenBy?: string;
  /** `invalid`: the rule the name breaks, as the system enforces it. */
  invalidReason?: string;
  /** `failed`: check again. Leave it out and there is no Try again. */
  onRetry?: () => void;
  /** The label. Default "Address". */
  label?: string;
  /** The line under it. */
  hint?: string;
}

/* `iconClassName` colours the icon alone: Failed keeps its sentence grey (Figma `2190:2804`), so only the icon says "warning". */
const STATE: Record<Exclude<DomainAddressState, 'empty'>, { icon?: IconName; className: string; iconClassName?: string }> = {
  checking: { className: 'text-text-secondary' },
  available: { icon: 'check-circle', className: 'text-accent-success-outline-content-default' },
  taken: { icon: 'warning-circle', className: 'text-accent-critical-outline-content-default' },
  invalid: { icon: 'warning-circle', className: 'text-accent-critical-outline-content-default' },
  failed: { icon: 'warning', className: 'text-text-secondary', iconClassName: 'text-accent-warning-outline-content-default' },
};

export const DomainAddressPreview = React.forwardRef<HTMLDivElement, DomainAddressPreviewProps>(
  (
    {
      className,
      state,
      address,
      takenBy,
      invalidReason,
      onRetry,
      label = 'Address',
      hint = 'Made from the name as you type it. It can’t be edited, and it stays the same if the domain is renamed later.',
      ...props
    },
    ref,
  ) => {
    const shown = state === 'empty' ? undefined : state === 'invalid' ? '—' : address;
    const message =
      state === 'checking'
        ? 'Checking the address…'
        : state === 'available'
          ? 'Available'
          : state === 'taken'
            ? `${takenBy ?? 'Another domain'} already has this address. Choose another name.`
            : state === 'invalid'
              ? `This name can’t make an address${invalidReason ? `: ${invalidReason}` : '.'}`
              : state === 'failed'
                ? 'The address couldn’t be checked.'
                : '';
    const look = state === 'empty' ? undefined : STATE[state];

    return (
      <div ref={ref} className={cn('flex flex-col gap-1.5 font-sans', className)} {...props}>
        <p className="m-0 text-label-sm-medium text-text-primary">{label}</p>
        <div className="flex h-10 min-w-0 items-center gap-2 rounded-md border border-stroke-subtle bg-surface-neutral-subtle px-3">
          <Icon name="lock-simple" size="sm" aria-hidden="true" className="shrink-0 text-text-tertiary" />
          {shown ? (
            <span className="truncate text-body-sm-regular text-text-primary">{shown}</span>
          ) : (
            <span className="truncate text-body-sm-regular text-text-secondary">Type a name to see its address</span>
          )}
        </div>
        <div role="status" aria-live="polite" className="empty:hidden">
          {message && (
            <p className={cn('m-0 flex items-start gap-1.5 text-body-sm-regular', look?.className)}>
              {look?.icon && <Icon name={look.icon} size="sm" aria-hidden="true" className={cn('mt-0.5 shrink-0', look.iconClassName)} />}
              <span>
                {message}
                {state === 'failed' && onRetry && (
                  <>
                    {' '}
                    <Button variant="link" size="sm" className="h-auto px-0" onClick={onRetry}>
                      Try again
                    </Button>
                  </>
                )}
              </span>
            </p>
          )}
        </div>
        <p className="m-0 text-body-sm-regular text-text-secondary">{hint}</p>
      </div>
    );
  },
);
DomainAddressPreview.displayName = 'DomainAddressPreview';
