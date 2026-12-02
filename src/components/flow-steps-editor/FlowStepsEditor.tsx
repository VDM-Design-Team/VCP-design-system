import * as React from 'react';
import { cn } from '../../lib/cn';
import { checkFlowRoute, type FlowStep } from '../../lib/flow-route';
import { Button } from '../../atoms/button';
import { Icon } from '../../atoms/icon';
import { IconButton } from '../../atoms/icon-button';
import { Select } from '../../atoms/select';

/**
 * FlowStepsEditor — the steps of a flow's route, to build and change: the owning domain fixed as step 1, then the
 * domains after it, each of which can move up, move down or be removed, and a row to add the next one. Part of the V2
 * Flows feature (AV VCP-14289, audit brief ADMIN-D33-01). One control, so a component.
 *
 * **The rules are V2's, kept exactly** (`checkFlowRoute` in `lib/flow-route`): the owner is step 1 and cannot move or be
 * removed; a route needs at least one more domain; a domain may come back later but never twice in a row.
 *
 * - **Adding prevents a repeat.** The add list disables the domain that is already the last step.
 * - **Moving and removing never fix anything silently.** If a move puts a domain right after itself, both steps stay
 *   where the person put them and the second says why it is wrong: "Development comes twice in a row. Move or remove one."
 *   Nothing else in the route changes.
 * - **"Add at least one domain"** is the caller's to show (`showRequired`), once a save has been tried: an empty editor
 *   that has just opened is not an error.
 * - **Focus never drops.** A moved step keeps focus on the same button, or on its other arrow when that one is now
 *   disabled. Removing a step hands focus to the next step's ✕, else the previous one's, else the add list. Each change
 *   is announced: "Development moved to step 3."
 *
 * It is controlled: `steps` are the caller's, and every change comes back through `onChange` with the whole new list.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface FlowStepsEditorProps extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'onChange'> {
  /** Step 1: the domain that owns the flow. `''` when step 1 is not one domain (`ownerLabel` then says what it is). */
  owner: string;
  /** What step 1 reads when it is not one domain: "Each starting domain" in the Super Admin's bulk Add. */
  ownerLabel?: string;
  /** The steps after the owner, in order. */
  steps: readonly FlowStep[];
  onChange: (steps: FlowStep[]) => void;
  /** Every domain a step can go to, in the order to list them. */
  domains: readonly string[];
  /** Show "Add at least one domain" when there is no step after the owner: after a save was tried. */
  showRequired?: boolean;
  /** The group's visible name. */
  label?: string;
  /** Under the name: what step 1 is. Defaults to "Flows always start at {owner}, the domain that owns them." */
  hint?: React.ReactNode;
  disabled?: boolean;
}

let nextId = 0;
const newStepId = () => `flow-step-${(nextId += 1)}`;

type ButtonKind = 'up' | 'down' | 'remove';

export const FlowStepsEditor = React.forwardRef<HTMLFieldSetElement, FlowStepsEditorProps>(
  (
    {
      className,
      owner,
      ownerLabel,
      steps,
      onChange,
      domains,
      showRequired = false,
      label = 'Steps',
      hint,
      disabled = false,
      ...props
    },
    ref,
  ) => {
    const hintId = React.useId();
    const requiredId = React.useId();
    const [adding, setAdding] = React.useState('');
    const [announcement, setAnnouncement] = React.useState('');
    const buttons = React.useRef(new Map<string, HTMLButtonElement | null>());
    const addRef = React.useRef<HTMLSelectElement>(null);
    /* Where focus goes once the new list has rendered: a step's button, or the add list. */
    const [focusTarget, setFocusTarget] = React.useState<{ id: string; kind: ButtonKind } | 'add' | null>(null);

    const check = checkFlowRoute(owner, steps);
    const ownerName = owner || ownerLabel || 'The starting domain';
    const last = steps.length ? steps[steps.length - 1].domain : owner;

    React.useLayoutEffect(() => {
      if (!focusTarget) return;
      if (focusTarget === 'add') addRef.current?.focus();
      else {
        const { id, kind } = focusTarget;
        const el = buttons.current.get(`${id}:${kind}`);
        const other = buttons.current.get(`${id}:${kind === 'up' ? 'down' : 'up'}`);
        // A step moved to the top or the bottom: its arrow that way is disabled now, so the other arrow takes focus.
        if (el && !el.disabled && el.getAttribute('aria-disabled') !== 'true') el.focus();
        else if (other) other.focus();
      }
      setFocusTarget(null);
    }, [focusTarget]);

    const move = (index: number, by: -1 | 1) => {
      const to = index + by;
      if (to < 0 || to >= steps.length) return;
      const next = [...steps];
      [next[index], next[to]] = [next[to], next[index]];
      onChange(next);
      // Step numbers count the owner, so a later step's index is its number minus 2.
      setAnnouncement(`${steps[index].domain} moved to step ${to + 2}.`);
      setFocusTarget({ id: steps[index].id, kind: by < 0 ? 'up' : 'down' });
    };

    const remove = (index: number) => {
      const removed = steps[index];
      const next = steps.filter((_, i) => i !== index);
      onChange(next);
      setAnnouncement(`${removed.domain} removed from step ${index + 2}.`);
      const after = next[index] ?? next[index - 1];
      setFocusTarget(after ? { id: after.id, kind: 'remove' } : 'add');
    };

    const add = () => {
      if (!adding) return;
      onChange([...steps, { id: newStepId(), domain: adding }]);
      setAnnouncement(`${adding} added as step ${steps.length + 2}.`);
      setAdding('');
      setFocusTarget('add');
    };

    const hintText = hint ?? (owner ? `Flows always start at ${owner}, the domain that owns them.` : undefined);
    const required = showRequired && check.tooShort;

    return (
      <fieldset
        ref={ref}
        disabled={disabled}
        /* Invalid as a whole, so a blocked save can bring focus here (focusFirstInvalid). */
        aria-invalid={required || check.backToBack.length > 0 ? true : undefined}
        aria-describedby={[hintText ? hintId : null, required ? requiredId : null].filter(Boolean).join(' ') || undefined}
        className={cn('m-0 flex min-w-0 flex-col gap-2 border-0 p-0 font-sans', className)}
        {...props}
      >
        <legend className="mb-1 p-0 text-label-sm-medium text-text-primary">{label}</legend>
        {hintText && (
          <p id={hintId} className="m-0 text-body-sm-regular text-text-tertiary">
            {hintText}
          </p>
        )}

        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          <li className="flex min-h-12 items-center gap-3 rounded-md border border-stroke-subtle bg-surface-neutral-faint px-3 py-2">
            <span aria-hidden="true" className="w-5 text-caption-md-regular text-text-tertiary">
              1.
            </span>
            <span className="min-w-0 flex-1 text-body-sm-medium text-text-primary">
              <span className="sr-only">Step 1: </span>
              {ownerName}
            </span>
            <span className="flex items-center gap-1 text-caption-md-medium text-text-tertiary">
              <Icon name="lock-simple" size={16} aria-hidden="true" />
              Owner
              <span className="sr-only">, can’t be moved or removed</span>
            </span>
          </li>

          {steps.map((step, i) => {
            const repeats = check.backToBack.includes(i);
            const errorId = `${step.id}-error`;
            const n = i + 2;
            const ref = (kind: ButtonKind) => (el: HTMLButtonElement | null) => {
              buttons.current.set(`${step.id}:${kind}`, el);
            };
            return (
              <li
                key={step.id}
                className={cn(
                  'flex flex-col gap-1 rounded-md border bg-surface-elevated px-3 py-2',
                  repeats ? 'border-accent-critical-outline-border-default' : 'border-stroke-default',
                )}
              >
                <div className="flex min-h-8 items-center gap-3">
                  <span aria-hidden="true" className="w-5 text-caption-md-regular text-text-tertiary">
                    {n}.
                  </span>
                  <span className="min-w-0 flex-1 text-body-sm-medium text-text-primary">
                    <span className="sr-only">Step {n}: </span>
                    {step.domain}
                  </span>
                  <div className="flex items-center gap-1">
                    <IconButton
                      ref={ref('up')}
                      size="sm"
                      variant="neutral-tertiary"
                      icon="arrow-up"
                      label={`Move ${step.domain} up`}
                      aria-describedby={repeats ? errorId : undefined}
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    />
                    <IconButton
                      ref={ref('down')}
                      size="sm"
                      variant="neutral-tertiary"
                      icon="arrow-down"
                      label={`Move ${step.domain} down`}
                      aria-describedby={repeats ? errorId : undefined}
                      disabled={i === steps.length - 1}
                      onClick={() => move(i, 1)}
                    />
                    <IconButton
                      ref={ref('remove')}
                      size="sm"
                      variant="critical-tertiary"
                      icon="x"
                      label={`Remove ${step.domain}`}
                      aria-describedby={repeats ? errorId : undefined}
                      onClick={() => remove(i)}
                    />
                  </div>
                </div>
                {repeats && (
                  <p id={errorId} className="m-0 flex items-start gap-1 pl-8 text-caption-md-medium text-accent-critical-outline-content-default">
                    <Icon name="warning-circle" size={16} className="shrink-0" aria-hidden="true" />
                    {step.domain} comes twice in a row. Move or remove one.
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        {/* Wraps in a narrow column (the bulk Add's right half): the button drops under the list rather than overflowing. */}
        <div className="flex flex-wrap items-start gap-2">
          <Select
            ref={addRef}
            aria-label="Domain to add"
            placeholder="Choose the next domain"
            value={adding}
            onChange={setAdding}
            options={domains.map((d) => ({
              value: d,
              label: d === last ? `${d} (already the last step)` : d,
              disabled: d === last,
            }))}
            className="min-w-48 flex-1"
          />
          <Button className="shrink-0" variant="secondary" iconLeft={<Icon name="plus" size={16} />} onClick={add} disabled={!adding}>
            Add step
          </Button>
        </div>

        {required && (
          <p id={requiredId} role="alert" className="m-0 flex items-start gap-1 text-caption-md-medium text-accent-critical-outline-content-default">
            <Icon name="warning-circle" size={16} className="shrink-0" aria-hidden="true" />
            Add at least one domain after {ownerName}.
          </p>
        )}

        <span role="status" aria-live="polite" className="sr-only">
          {announcement}
        </span>
      </fieldset>
    );
  },
);
FlowStepsEditor.displayName = 'FlowStepsEditor';

export type { FlowStep };
