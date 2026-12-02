import * as React from 'react';
import { cn } from '../../lib/cn';
import { checkFlowSteps, flowStepStages, newFlowStep, type FlowStep } from '../../lib/flow-route';
import { Button } from '../../atoms/button';
import { Checkbox } from '../../atoms/checkbox';
import { FlowRoute } from '../../atoms/flow-route';
import { Icon } from '../../atoms/icon';
import { IconButton } from '../../atoms/icon-button';
import { Select } from '../../atoms/select';

/**
 * FlowStepsEditor — the **Steps** card of a flow: a Start step and a Last step, each a domain to choose ("First step",
 * "Last step" until one is), a **+** between them to add steps in between, and **Customize** on a step to leave out some
 * of its domain's stages. Part of the V2 Flows feature (AV VCP-14289), redesigned 2 Dec 2026. One control, so a component.
 *
 * - **Every step is chosen, none is fixed.** A flow can start at any domain (decided 2 Dec 2026); a domain can come back
 *   later (Start and Last can be the same), never twice in a row (`checkFlowSteps` in `lib/flow-route`).
 * - **Steps are added before the Last step** and removed with their ✕. Start and Last can't be removed: a route always has
 *   both. To change the order, choose another domain at a step.
 * - **Customize** opens the step's stages under it: Draft (Start step only), Pending, In Progress, the domain's own stages
 *   (`domainStages`), Handoff, Completed. Untick one to leave it out at that step; Completed always stays. Who may
 *   customize which step is the caller's (`canCustomize`): a Super Admin every step, an Admin their own domain's.
 *   A step that can't be customized keeps its button, inert, and says why (`customizeHint`).
 * - **Errors wait for a save, except a repeat.** A step with no domain says so once a save was tried (`showErrors`). A
 *   domain right after itself says so at once, at the second step.
 * - **Focus never drops.** Adding a step takes focus to its domain. Removing one gives focus to the ✕ of the step now in
 *   its place, else the one before, else the **+**. Each change is announced.
 *
 * It is controlled: `steps` are the caller's, and every change comes back through `onChange` with the whole new list.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface FlowStepsEditorProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange' | 'title'> {
  /** Every step, Start first and Last last: always two or more. `toFlowSteps()` gives an empty Start and Last. */
  steps: readonly FlowStep[];
  onChange: (steps: FlowStep[]) => void;
  /** Every domain a step can be, in the order to list them. */
  domains: readonly string[];
  /** Which steps may be customized, by domain. Leave it out for no **Customize** at all. */
  canCustomize?: (domain: string) => boolean;
  /** Says who may customize what, under the description. Steps that can't be customized point to it. */
  customizeHint?: React.ReactNode;
  /** Each domain's own stages after In Progress, by domain: `{ Development: ['For review', …, 'Confirmed prod'] }`. */
  domainStages?: Readonly<Record<string, readonly string[]>>;
  /** Say which steps still need a domain: set it once a save was tried. */
  showErrors?: boolean;
  /** The card's heading. */
  title?: string;
  /** Under the heading. */
  description?: React.ReactNode;
  disabled?: boolean;
}

const DEFAULT_DESCRIPTION = 'The work goes through these domains in order. A domain can come back later, never twice in a row.';

export const FlowStepsEditor = React.forwardRef<HTMLElement, FlowStepsEditorProps>(
  (
    {
      className,
      steps,
      onChange,
      domains,
      canCustomize,
      customizeHint,
      domainStages = {},
      showErrors = false,
      title = 'Steps',
      description = DEFAULT_DESCRIPTION,
      disabled = false,
      ...props
    },
    ref,
  ) => {
    const ids = { heading: React.useId(), hint: React.useId(), base: React.useId() };
    const [open, setOpen] = React.useState<string | null>(null);
    const [announcement, setAnnouncement] = React.useState('');
    const selects = React.useRef(new Map<string, HTMLSelectElement | null>());
    const removes = React.useRef(new Map<string, HTMLButtonElement | null>());
    const addRef = React.useRef<HTMLButtonElement>(null);
    /* Where focus goes once the new list has rendered. */
    const [focusTarget, setFocusTarget] = React.useState<{ id: string; kind: 'select' | 'remove' } | 'add' | null>(null);

    const check = checkFlowSteps(steps);
    const lastIndex = steps.length - 1;
    const nameOf = (i: number) => (i === 0 ? 'First step' : i === lastIndex ? 'Last step' : `Step ${i + 1}`);

    React.useLayoutEffect(() => {
      if (!focusTarget) return;
      if (focusTarget === 'add') addRef.current?.focus();
      else (focusTarget.kind === 'select' ? selects : removes).current.get(focusTarget.id)?.focus();
      setFocusTarget(null);
    }, [focusTarget]);

    const update = (i: number, patch: Partial<FlowStep>) => onChange(steps.map((s, j) => (j === i ? { ...s, ...patch } : s)));

    const add = () => {
      const step = newFlowStep();
      const next = [...steps.slice(0, lastIndex), step, steps[lastIndex]];
      onChange(next);
      setAnnouncement(`Step ${lastIndex + 1} added before the last step. Choose its domain.`);
      setFocusTarget({ id: step.id, kind: 'select' });
    };

    const remove = (i: number) => {
      const removed = steps[i];
      const next = steps.filter((_, j) => j !== i);
      onChange(next);
      if (open === removed.id) setOpen(null);
      setAnnouncement(`Step ${i + 1}${removed.domain ? `, ${removed.domain},` : ''} removed.`);
      /* The step now in its place, else the one before, if it is a step between; else the +. */
      const after = next[i] && i < next.length - 1 ? next[i] : next[i - 1] && i - 1 > 0 ? next[i - 1] : null;
      setFocusTarget(after ? { id: after.id, kind: 'remove' } : 'add');
    };

    const choose = (i: number, domain: string) => {
      /* Another domain has other stages: what was left out no longer applies. */
      update(i, { domain, skip: undefined });
    };

    const toggleStage = (i: number, stage: string, kept: boolean) => {
      const skip = new Set(steps[i].skip ?? []);
      if (kept) skip.delete(stage);
      else skip.add(stage);
      update(i, { skip: [...skip] });
    };

    const errorOf = (i: number): string | undefined => {
      const step = steps[i];
      if (check.backToBack.includes(i)) {
        return i === lastIndex
          ? `${step.domain} comes twice in a row. Choose another domain, or add a step between them.`
          : `${step.domain} comes twice in a row. Choose another domain for step ${i + 1}, or remove it.`;
      }
      if (showErrors && check.missing.includes(i)) {
        return i === 0
          ? 'Choose the domain this flow starts at.'
          : i === lastIndex
            ? 'Choose the domain this flow ends at.'
            : `Choose a domain for step ${i + 1}, or remove it.`;
      }
      return undefined;
    };

    /* Laid out as a step row, its number and trailing buttons kept as empty space, so it is exactly as wide as the
       domain fields above and below it. */
    const addButton = (
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="size-6 shrink-0" />
        <Button
          ref={addRef}
          variant="neutral"
          size="sm"
          fullWidth
          className="min-w-0 flex-1 border-dashed"
          iconLeft={<Icon name="plus" size={16} aria-hidden="true" />}
          disabled={disabled}
          onClick={add}
        >
          <span className="sr-only">Add a step before the last step</span>
        </Button>
        {canCustomize && <CustomizeSpacer />}
        <span aria-hidden="true" className="size-9 shrink-0" />
      </div>
    );

    return (
      <section
        ref={ref}
        aria-labelledby={ids.heading}
        className={cn('flex min-w-0 flex-col gap-4 rounded-md border border-stroke-default bg-surface-elevated p-4 font-sans', className)}
        {...props}
      >
        <div className="flex flex-col gap-1">
          <h3 id={ids.heading} className="m-0 text-body-md-semibold text-text-primary">
            {title}
          </h3>
          {description && <p className="m-0 text-body-sm-regular text-text-tertiary">{description}</p>}
          {canCustomize && customizeHint && (
            <p id={ids.hint} className="m-0 flex items-start gap-1 text-body-sm-regular text-text-tertiary">
              <Icon name="info" size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {customizeHint}
            </p>
          )}
        </div>

        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {steps.map((step, i) => {
            const n = i + 1;
            const middle = i > 0 && i < lastIndex;
            const error = errorOf(i);
            const stages = step.domain ? flowStepStages(domainStages[step.domain], { start: i === 0 }) : [];
            const skip = (step.skip ?? []).filter((s) => stages.includes(s));
            const kept = stages.filter((s) => !skip.includes(s));
            const allowed = !!step.domain && !!canCustomize?.(step.domain);
            const expanded = open === step.id && allowed;
            /* By position, not by the step's id: an id can hold anything, an id reference can't. */
            const panelId = `${ids.base}-stages-${i}`;
            const keepsLastId = `${ids.base}-keeps-last-${i}`;
            return (
              <li key={step.id} className="flex flex-col gap-3">
                {i === lastIndex && addButton}
                <div className="flex flex-col gap-2">
                  <div className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-2 flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-neutral-faint text-caption-md-medium text-text-secondary"
                    >
                      {n}
                    </span>
                    <div className="min-w-0 flex-1">
                      <Select
                        ref={(el) => {
                          selects.current.set(step.id, el);
                        }}
                        aria-label={nameOf(i)}
                        placeholder={i === 0 ? 'First step' : i === lastIndex ? 'Last step' : 'Choose a domain'}
                        value={step.domain}
                        onChange={(d) => choose(i, d)}
                        options={[...domains]}
                        error={error}
                        disabled={disabled}
                        fullWidth
                      />
                    </div>
                    {canCustomize && (
                      <Button
                        variant="neutral-tertiary"
                        size="sm"
                        className="mt-0.5 shrink-0"
                        disabled={disabled || !step.domain}
                        aria-disabled={step.domain && !allowed ? true : undefined}
                        aria-describedby={step.domain && !allowed && customizeHint ? ids.hint : undefined}
                        aria-expanded={allowed ? expanded : undefined}
                        aria-controls={expanded ? panelId : undefined}
                        aria-label={`Customize the stages of ${nameOf(i).toLowerCase()}${step.domain ? `, ${step.domain}` : ''}`}
                        iconRight={<Icon name={expanded ? 'caret-up' : 'caret-down'} size={16} aria-hidden="true" />}
                        onClick={() => allowed && setOpen(expanded ? null : step.id)}
                      >
                        Customize
                      </Button>
                    )}
                    {middle ? (
                      <IconButton
                        ref={(el) => {
                          removes.current.set(step.id, el);
                        }}
                        size="sm"
                        variant="critical-tertiary"
                        icon="x"
                        label={`Remove step ${n}${step.domain ? `, ${step.domain}` : ''}`}
                        disabled={disabled}
                        className="mt-0.5"
                        onClick={() => remove(i)}
                      />
                    ) : (
                      <span aria-hidden="true" className="size-9 shrink-0" />
                    )}
                  </div>

                  {expanded ? (
                    <div
                      id={panelId}
                      role="group"
                      aria-labelledby={`${panelId}-title`}
                      className="ml-8 flex min-w-0 flex-col gap-2 rounded-md bg-surface-neutral-faint p-3"
                    >
                      <div className="flex flex-col gap-0.5">
                        <p id={`${panelId}-title`} className="m-0 text-label-sm-medium text-text-primary">
                          Stages in {step.domain} at this step
                        </p>
                        <p className="m-0 text-body-sm-regular text-text-tertiary">
                          Untick a stage to leave it out: an AV goes from the stage before it straight to the next one.
                        </p>
                      </div>
                      <div className="-m-3 flex flex-wrap">
                        {stages.map((stage, s) => {
                          const isLast = s === stages.length - 1;
                          return (
                            <Checkbox
                              key={stage}
                              label={stage}
                              checked={!skip.includes(stage)}
                              disabled={disabled || isLast}
                              aria-describedby={isLast ? keepsLastId : undefined}
                              onChange={(on) => toggleStage(i, stage, on)}
                            />
                          );
                        })}
                      </div>
                      <p id={keepsLastId} className="m-0 text-caption-md-regular text-text-tertiary">
                        {stages[stages.length - 1]} always stays: the step ends there.
                      </p>
                      <FlowRoute steps={kept} size="sm" label={`Stages at ${nameOf(i).toLowerCase()}`} />
                    </div>
                  ) : (
                    skip.length > 0 && (
                      <div className="ml-8 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-caption-md-medium text-text-tertiary">
                          {skip.length === 1 ? '1 stage left out' : `${skip.length} stages left out`}:
                        </span>
                        <FlowRoute steps={kept} size="sm" label={`Stages at ${nameOf(i).toLowerCase()}`} />
                      </div>
                    )
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <span role="status" aria-live="polite" className="sr-only">
          {announcement}
        </span>
      </section>
    );
  },
);
FlowStepsEditor.displayName = 'FlowStepsEditor';

/** Holds a Customize button's width in the + row, unseen and out of the tab order, so the + lines up with the fields. */
function CustomizeSpacer() {
  return (
    <Button
      variant="neutral-tertiary"
      size="sm"
      tabIndex={-1}
      aria-hidden="true"
      className="invisible shrink-0"
      iconRight={<Icon name="caret-down" size={16} aria-hidden="true" />}
    >
      Customize
    </Button>
  );
}

export type { FlowStep };
