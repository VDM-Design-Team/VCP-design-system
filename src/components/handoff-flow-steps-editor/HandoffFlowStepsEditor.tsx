import * as React from 'react';
import { cn } from '../../lib/cn';
import { dragImageOfRow } from '../../lib/drag-image';
import {
  checkHandoffFlowSteps,
  handoffFlowBlockLabel,
  handoffFlowBlockReason,
  handoffFlowStepStages,
  newHandoffFlowStep,
  type HandoffFlowStep,
  type HandoffFlowUnavailableDomains,
} from '../../lib/handoff-flow-route';
import { Button } from '../../atoms/button';
import { Checkbox } from '../../atoms/checkbox';
import { HandoffFlowRoute } from '../../atoms/handoff-flow-route';
import { Icon } from '../../atoms/icon';
import { IconButton } from '../../atoms/icon-button';
import { Select } from '../../atoms/select';

/**
 * HandoffFlowStepsEditor — the **Steps** card of a flow: a Start step and a Last step, each a domain to choose ("First step",
 * "Last step" until one is), a **+** between them to add steps in between, and **Customize** on a step to leave out some
 * of its domain's stages. Part of the V2 Handoff Flows feature (AV VCP-14289), redesigned 2 Dec 2026. One control, so a component.
 *
 * - **Every step is chosen, unless the first is set.** A Super Admin's flow can start at any domain (decided 2 Dec 2026);
 *   an Admin's starts in their own domain, and that step is shown locked, not chosen (`lockedStart`, decided 8 Dec 2026).
 *   A domain can come back later (Start and Last can be the same), never twice in a row (`checkHandoffFlowSteps` in
 *   `lib/handoff-flow-route`).
 * - **Steps are added before the Last step.** Every step but the first is removed with its ✕ (the Last step too, decided
 *   2 Dec 2026): removing the Last step makes the one before it the Last. A route always has a first and a last step,
 *   so with only two there is no ✕.
 * - **Every step but the first can be moved** by the grip at its left (decided 2 Dec 2026): drag it, or focus it and press
 *   Space to pick the step up, ↑ / ↓ to move it, Space to drop it, Escape to put it back. The first step never moves and
 *   nothing goes above it. Names follow the place: a step moved to the end is the Last step. With one step after the
 *   first there is nothing to reorder or remove: no grip and no ✕.
 * - **Customize** opens the step's stages under it, under one heading, "Stages in Development at this step" (decided
 *   8 Dec 2026: no other text around the boxes): Draft (Start step only), Pending, In Progress, the domain's own stages
 *   (`domainStages`), Handoff, Completed. Untick one to leave it out at that step; Completed always stays, its box ticked
 *   and dimmed, and a screen reader hears why. Who may customize which step is the caller's (`canCustomize`): a Super
 *   Admin every step, an Admin their own domain's. A step that can't be customized keeps its button, inert, and says why
 *   (`customizeHint`, shown once such a step is there).
 * - **Errors wait for a save, except a repeat.** A step with no domain says so once a save was tried (`showErrors`). A
 *   domain right after itself says so at once, at the second step.
 * - **Focus never drops.** Adding a step takes focus to its domain. Removing one gives focus to the ✕ of the step now in
 *   its place, else the one before, else the **+**. A step moved with the keyboard keeps focus on its grip. Each change
 *   is announced.
 *
 * - **A domain that can't take new AVs** (`unavailableDomains`: Handoff Flows off, or inactive; designed 7 Dec 2026) is listed
 *   but can't be chosen, its reason in brackets: "Quality Assurance (Handoff Flows is off)". A step already on one says so under
 *   its list in the warning colour ("Handoff Flows is off in Quality Assurance. While this step is here, the flow can't take new
 *   AVs. Choose another domain, or remove the step."). It is a warning, not an error: the flow can still be saved.
 * - **Read-only while AVs use the flow** (`readOnly`, decided 7 Dec 2026): the route as numbered domains, with no domain
 *   lists, grips, Customize, ✕ or +. The caller says why in `notice`, under the description: Edit Flow's "It's in use on
 *   3 AVs, so its steps can't change". Stages left out stay as they were saved.
 *
 * It is controlled: `steps` are the caller's, and every change comes back through `onChange` with the whole new list.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface HandoffFlowStepsEditorProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange' | 'title'> {
  /** Every step, Start first and Last last: always two or more. `toHandoffFlowSteps()` gives an empty Start and Last. */
  steps: readonly HandoffFlowStep[];
  onChange: (steps: HandoffFlowStep[]) => void;
  /** Every domain a step can be, in the order to list them. */
  domains: readonly string[];
  /** Which steps may be customized, by domain. Leave it out for no **Customize** at all. */
  canCustomize?: (domain: string) => boolean;
  /**
   * Says who may customize what, under the description, once a step that can't be customized is there. Those steps
   * point to it.
   */
  customizeHint?: React.ReactNode;
  /**
   * The first step is set, not chosen: an Admin's flow starts in their own domain (decided 8 Dec 2026). It shows as a
   * locked field, the domain then `note` ("Your domain") and a lock, with no list, and can't be moved or removed. Its
   * stages can still be customized, as `canCustomize` says.
   *
   * With `label`, the step stands for several domains at once: a Super Admin's flow for several domains starts in each
   * ("Each assigned domain", decided 8 Dec 2026). The field says `label`, the step needs no domain, and its Customize is
   * inert, described by `hint` under the steps.
   */
  lockedStart?: { note?: string; label?: string; hint?: React.ReactNode };
  /** Each domain's own stages after In Progress, by domain: `{ Development: ['For review', …, 'Confirmed prod'] }`. */
  domainStages?: Readonly<Record<string, readonly string[]>>;
  /** Say which steps still need a domain: set it once a save was tried. */
  showErrors?: boolean;
  /** The card's heading. */
  title?: string;
  /** Under the heading. */
  description?: React.ReactNode;
  disabled?: boolean;
  /** Domains that can't take new AVs, and why: listed but not choosable, and a step on one is warned. */
  unavailableDomains?: HandoffFlowUnavailableDomains;
  /** The route as it is, to read, not change: a flow AVs use. Say why in `notice`. */
  readOnly?: boolean;
  /** Under the description, above the steps: why they can't change, and anything that goes with it. */
  notice?: React.ReactNode;
}

const DEFAULT_DESCRIPTION = 'The work goes through these domains in order. A domain can come back later, never twice in a row.';
const READ_ONLY_DESCRIPTION = 'The work goes through these domains in order.';

export const HandoffFlowStepsEditor = React.forwardRef<HTMLElement, HandoffFlowStepsEditorProps>(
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
      description: descriptionProp,
      disabled = false,
      readOnly = false,
      notice,
      unavailableDomains = {},
      lockedStart,
      ...props
    },
    ref,
  ) => {
    const ids = { heading: React.useId(), hint: React.useId(), base: React.useId() };
    /* Every domain is listed; one that can't take new AVs says why and can't be chosen. */
    const domainOptions = domains.map((d) =>
      unavailableDomains[d] ? { value: d, label: handoffFlowBlockLabel(d, unavailableDomains[d]), disabled: true } : d,
    );
    const description = descriptionProp === undefined ? (readOnly ? READ_ONLY_DESCRIPTION : DEFAULT_DESCRIPTION) : descriptionProp;
    const [open, setOpen] = React.useState<string | null>(null);
    const [announcement, setAnnouncement] = React.useState('');
    const selects = React.useRef(new Map<string, HTMLSelectElement | null>());
    const removes = React.useRef(new Map<string, HTMLButtonElement | null>());
    const grips = React.useRef(new Map<string, HTMLButtonElement | null>());
    const rows = React.useRef(new Map<string, HTMLDivElement | null>());
    const addRef = React.useRef<HTMLButtonElement>(null);
    /* Where focus goes once the new list has rendered. */
    const [focusTarget, setFocusTarget] = React.useState<{ id: string; kind: 'select' | 'remove' } | 'add' | null>(null);
    /* A keyboard move in progress: the step picked up, and the order as it would be if dropped now. `onChange` hears
       nothing until the drop, so Escape can put everything back. */
    const [grabId, setGrabId] = React.useState<string | null>(null);
    const [draft, setDraft] = React.useState<readonly HandoffFlowStep[] | null>(null);
    /* A pointer drag in progress: the step dragged, and the step it is over. */
    const [dragId, setDragId] = React.useState<string | null>(null);
    const [overId, setOverId] = React.useState<string | null>(null);
    /* The grip to give focus back to once a move has rendered. Moving a node can blur it, so a pending refocus also
       means "that blur is ours". */
    const refocus = React.useRef<string | null>(null);

    const current = draft ?? steps;
    const check = checkHandoffFlowSteps(current);
    const lastIndex = current.length - 1;
    const nameOf = (i: number) => (i === 0 ? 'First step' : i === lastIndex ? 'Last step' : `Step ${i + 1}`);
    /* Where a step is, in words: "step 2", "the last step". */
    const placeOf = (i: number) => (i === lastIndex ? 'the last step' : `step ${i + 1}`);
    const whoOf = (step: HandoffFlowStep) => step.domain || 'The empty step';
    /* Every step after the first can move, once there are two of them to swap. */
    const movable = current.length > 2;

    React.useLayoutEffect(() => {
      if (!focusTarget) return;
      if (focusTarget === 'add') addRef.current?.focus();
      else (focusTarget.kind === 'select' ? selects : removes).current.get(focusTarget.id)?.focus();
      setFocusTarget(null);
    }, [focusTarget]);

    const order = current.map((s) => s.id).join('|');
    React.useLayoutEffect(() => {
      if (!refocus.current) return;
      const grip = grips.current.get(refocus.current);
      refocus.current = null;
      grip?.focus();
    }, [order]);

    const update = (i: number, patch: Partial<HandoffFlowStep>) => onChange(current.map((s, j) => (j === i ? { ...s, ...patch } : s)));

    const add = () => {
      const step = newHandoffFlowStep();
      const next = [...current.slice(0, lastIndex), step, current[lastIndex]];
      onChange(next);
      setAnnouncement(`Step ${lastIndex + 1} added before the last step. Choose its domain.`);
      setFocusTarget({ id: step.id, kind: 'select' });
    };

    const remove = (i: number) => {
      const removed = current[i];
      const next = current.filter((_, j) => j !== i);
      onChange(next);
      if (open === removed.id) setOpen(null);
      const newLast = next[next.length - 1];
      setAnnouncement(
        `${nameOf(i)}${removed.domain ? `, ${removed.domain},` : ''} removed.` +
          (i === lastIndex ? ` ${newLast.domain || `Step ${next.length}`} is the last step now.` : ''),
      );
      /* The ✕ of the step now in its place, else of the one before; else the +. Only steps after the first have a ✕,
         and only while there are three or more. */
      const hasRemove = (k: number) => k > 0 && next.length > 2 && !!next[k];
      const after = hasRemove(i) ? next[i] : hasRemove(i - 1) ? next[i - 1] : null;
      setFocusTarget(after ? { id: after.id, kind: 'remove' } : 'add');
    };

    const choose = (i: number, domain: string) => {
      /* Another domain has other stages: what was left out no longer applies. */
      update(i, { domain, skip: undefined });
    };

    const toggleStage = (i: number, stage: string, kept: boolean) => {
      const skip = new Set(current[i].skip ?? []);
      if (kept) skip.delete(stage);
      else skip.add(stage);
      update(i, { skip: [...skip] });
    };

    /* Moving: by the keyboard (grab, move, drop or cancel) or by the pointer (drag onto another step). Never to or
       from the first place. */
    const grab = (i: number) => {
      setGrabId(current[i].id);
      setDraft(steps);
      setAnnouncement(
        `${whoOf(current[i])} picked up, at ${placeOf(i)}. Use the up and down arrow keys to move it, space to drop it, escape to cancel.`,
      );
    };

    const move = (i: number, direction: 'up' | 'down') => {
      const to = i + (direction === 'up' ? -1 : 1);
      if (to < 1 || to > lastIndex) return;
      refocus.current = current[i].id;
      setDraft(moved(current, i, to));
      setAnnouncement(`${whoOf(current[i])} moved to ${placeOf(to)}.`);
    };

    const drop = (i: number) => {
      const next = draft;
      const changed = next !== null && next.map((s) => s.id).join('|') !== steps.map((s) => s.id).join('|');
      setGrabId(null);
      setDraft(null);
      setAnnouncement(`${whoOf(current[i])} dropped at ${placeOf(i)}.`);
      if (changed && next) onChange([...next]);
    };

    const cancel = (i: number) => {
      /* The blur from our own refocus is not the person leaving. */
      if (refocus.current) return;
      const step = current[i];
      const back = steps.findIndex((s) => s.id === step.id);
      setGrabId(null);
      setDraft(null);
      setAnnouncement(`Move cancelled. ${whoOf(step)} is back at ${back === steps.length - 1 ? 'the last step' : `step ${back + 1}`}.`);
    };

    const dropOn = (to: number) => {
      const from = current.findIndex((s) => s.id === dragId);
      setDragId(null);
      setOverId(null);
      if (from < 1 || to < 1 || from === to) return;
      onChange(moved(current, from, to));
      setAnnouncement(`${whoOf(current[from])} moved to ${placeOf(to)}.`);
    };

    const errorOf = (i: number): string | undefined => {
      const step = current[i];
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

    /* Laid out as a step row, its grip, number and trailing buttons kept as empty space, so it is exactly as wide as the
       domain fields above and below it. */
    const addButton = (
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="size-10 shrink-0" />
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

    const card = cn('flex min-w-0 flex-col gap-4 rounded-md border border-stroke-default bg-surface-elevated p-4 font-sans', className);
    const heading = (
      <h3 id={ids.heading} className="m-0 text-body-md-semibold text-text-primary">
        {title}
      </h3>
    );

    if (readOnly) {
      return (
        <section ref={ref} aria-labelledby={ids.heading} className={card} {...props}>
          <div className="flex flex-col gap-1">
            {heading}
            {description && <p className="m-0 text-body-sm-regular text-text-tertiary">{description}</p>}
          </div>
          {notice}
          <ol className="m-0 flex list-none flex-col gap-1 p-0" aria-label="Route">
            {steps.map((step, i) => (
              <li key={step.id} className="flex min-h-10 items-center gap-3 pl-5">
                <span
                  aria-hidden="true"
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-neutral-faint text-caption-md-medium text-text-secondary"
                >
                  {i + 1}
                </span>
                <span className="min-w-0 text-body-md-regular text-text-primary">
                  <span className="sr-only">{`Step ${i + 1}: `}</span>
                  {step.domain}
                </span>
              </li>
            ))}
          </ol>
        </section>
      );
    }

    return (
      <section ref={ref} aria-labelledby={ids.heading} className={card} {...props}>
        <div className="flex flex-col gap-1">
          {heading}
          {description && <p className="m-0 text-body-sm-regular text-text-tertiary">{description}</p>}
          {/* Only once a step that can't be customized is there: an Admin's new flow, in their own domain, needs no hint. */}
          {canCustomize && customizeHint && current.some((s) => s.domain && !canCustomize(s.domain)) && (
            <p id={ids.hint} className="m-0 flex items-start gap-1 text-body-sm-regular text-text-tertiary">
              <Icon name="info" size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
              {customizeHint}
            </p>
          )}
        </div>

        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {current.map((step, i) => {
            const n = i + 1;
            /* Every step but the first, while there are three or more: a route keeps a first and a last step. */
            const removable = i > 0 && movable;
            const error = errorOf(i);
            const block = step.domain ? unavailableDomains[step.domain] : undefined;
            /* A warning, never an error: the flow can be saved; it just can't take new AVs while the step is here. */
            const warning =
              block &&
              `${handoffFlowBlockReason({ domain: step.domain, reason: block })} While this step is here, the flow can’t take new AVs. ${
                removable ? 'Choose another domain, or remove the step.' : 'Choose another domain.'
              }`;
            const stages = step.domain ? handoffFlowStepStages(domainStages[step.domain], { start: i === 0 }) : [];
            const skip = (step.skip ?? []).filter((s) => stages.includes(s));
            const kept = stages.filter((s) => !skip.includes(s));
            /* The first step standing for several domains: nothing to customize here, each copy sets its own. */
            const byCopy = i === 0 && !!lockedStart?.label;
            const stepName = byCopy ? lockedStart?.label : step.domain;
            const allowed = !byCopy && !!step.domain && !!canCustomize?.(step.domain);
            const expanded = open === step.id && allowed;
            /* By position, not by the step's id: an id can hold anything, an id reference can't. */
            const panelId = `${ids.base}-stages-${i}`;
            const keepsLastId = `${ids.base}-keeps-last-${i}`;
            const grabbed = grabId === step.id;
            /* A dragged step can land on any step but the first. */
            const target = !!dragId && i > 0;
            return (
              <li
                key={step.id}
                className="flex flex-col gap-3"
                onDragOver={
                  target
                    ? (event) => {
                        event.preventDefault();
                        if (overId !== step.id) setOverId(step.id);
                      }
                    : undefined
                }
                onDrop={
                  target
                    ? (event) => {
                        event.preventDefault();
                        dropOn(i);
                      }
                    : undefined
                }
              >
                {i === lastIndex && addButton}
                <div className="flex flex-col gap-2">
                  <div
                    ref={(el) => {
                      rows.current.set(step.id, el);
                    }}
                    className={cn(
                      'flex items-start gap-2 rounded-md',
                      (dragId === step.id || grabbed) && 'bg-surface-neutral-subtle',
                      target && overId === step.id && dragId !== step.id && 'bg-surface-brand-faint',
                    )}
                  >
                    {i > 0 && movable ? (
                      <button
                        type="button"
                        ref={(el) => {
                          grips.current.set(step.id, el);
                        }}
                        aria-label={`Move ${nameOf(i).toLowerCase()}${step.domain ? `, ${step.domain}` : ''}`}
                        aria-describedby={`${ids.base}-grip-hint`}
                        aria-pressed={grabbed}
                        disabled={disabled}
                        draggable={!disabled && !grabId ? true : undefined}
                        onClick={() => (grabbed ? drop(i) : grab(i))}
                        onBlur={() => grabbed && cancel(i)}
                        onKeyDown={(event) => {
                          if (!grabbed) return;
                          if (event.key === 'Escape') {
                            /* Puts the step back; it doesn't close the dialog around the card. */
                            event.preventDefault();
                            event.stopPropagation();
                            cancel(i);
                            return;
                          }
                          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                          event.preventDefault();
                          move(i, event.key === 'ArrowUp' ? 'up' : 'down');
                        }}
                        onDragStart={(event) => {
                          /* The step's row follows the pointer, not the grip alone (`dragImageOfRow`). */
                          dragImageOfRow(event, rows.current.get(step.id) ?? event.currentTarget);
                          if (event.dataTransfer) {
                            event.dataTransfer.effectAllowed = 'move';
                            event.dataTransfer.setData('text/plain', step.id);
                          }
                          setDragId(step.id);
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setOverId(null);
                        }}
                        className={cn(
                          'inline-flex size-10 shrink-0 cursor-grab items-center justify-center rounded-sm hover:text-text-primary',
                          grabbed ? 'text-text-primary' : 'text-text-tertiary',
                          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
                          'disabled:cursor-not-allowed disabled:text-text-disabled',
                        )}
                      >
                        <Icon name="dots-six-vertical" size="lg" aria-hidden="true" />
                      </button>
                    ) : (
                      <span aria-hidden="true" className="size-10 shrink-0" />
                    )}
                    <span
                      aria-hidden="true"
                      className="mt-2 flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-neutral-faint text-caption-md-medium text-text-secondary"
                    >
                      {n}
                    </span>
                    <div className="min-w-0 flex-1">
                      {i === 0 && lockedStart ? (
                        /* Set, not chosen: the domain, what it is to them, and a lock. Read, not focused: nothing to do here. */
                        <div className="flex h-10 w-full items-center gap-2 rounded-md border border-stroke-subtle bg-surface-neutral-subtle px-3">
                          <span className="min-w-0 flex-1 truncate text-body-sm-medium text-text-primary">
                            <span className="sr-only">First step: </span>
                            {stepName}
                          </span>
                          {lockedStart.note && (
                            <span className="shrink-0 text-caption-md-regular text-text-tertiary">
                              <span className="sr-only">, </span>
                              {lockedStart.note}
                            </span>
                          )}
                          <Icon name="lock-simple" size={16} className="shrink-0 text-text-tertiary" aria-hidden="true" />
                          <span className="sr-only">, can’t be changed</span>
                        </div>
                      ) : (
                      <Select
                        ref={(el) => {
                          selects.current.set(step.id, el);
                        }}
                        aria-label={nameOf(i)}
                        placeholder={i === 0 ? 'First step' : i === lastIndex ? 'Last step' : 'Choose a domain'}
                        value={step.domain}
                        onChange={(d) => choose(i, d)}
                        options={domainOptions}
                        /* null, not undefined: the select keeps its place, and its focus, as a message comes and goes. */
                        error={error ?? null}
                        warning={warning || null}
                        disabled={disabled}
                        fullWidth
                      />
                      )}
                    </div>
                    {canCustomize && (
                      <Button
                        variant="neutral-tertiary"
                        size="sm"
                        className="mt-0.5 shrink-0"
                        disabled={disabled || !stepName}
                        aria-disabled={stepName && !allowed ? true : undefined}
                        aria-describedby={
                          byCopy ? (lockedStart?.hint ? `${ids.base}-start-hint` : undefined) : step.domain && !allowed && customizeHint ? ids.hint : undefined
                        }
                        aria-expanded={allowed ? expanded : undefined}
                        aria-controls={expanded ? panelId : undefined}
                        aria-label={`Customize the stages of ${nameOf(i).toLowerCase()}${stepName ? `, ${stepName}` : ''}`}
                        iconRight={<Icon name={expanded ? 'caret-up' : 'caret-down'} size={16} aria-hidden="true" />}
                        onClick={() => allowed && setOpen(expanded ? null : step.id)}
                      >
                        Customize
                      </Button>
                    )}
                    {removable ? (
                      <IconButton
                        ref={(el) => {
                          removes.current.set(step.id, el);
                        }}
                        size="sm"
                        variant="critical-tertiary"
                        icon="x"
                        label={`Remove ${nameOf(i).toLowerCase()}${step.domain ? `, ${step.domain}` : ''}`}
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
                      className="ml-20 flex min-w-0 flex-col gap-2 rounded-md bg-surface-neutral-faint p-3"
                    >
                      {/* The heading alone (decided 8 Dec 2026): the boxes say the rest. */}
                      <p id={`${panelId}-title`} className="m-0 text-label-sm-medium text-text-primary">
                        Stages in {step.domain} at this step
                      </p>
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
                      {/* Not shown (8 Dec 2026), still heard: why the last box can't be unticked. */}
                      <span id={keepsLastId} className="sr-only">
                        {stages[stages.length - 1]} always stays: the step ends there.
                      </span>
                    </div>
                  ) : (
                    skip.length > 0 && (
                      <div className="ml-20 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-caption-md-medium text-text-tertiary">
                          {skip.length === 1 ? '1 stage left out' : `${skip.length} stages left out`}:
                        </span>
                        <HandoffFlowRoute steps={kept} size="sm" label={`Stages at ${nameOf(i).toLowerCase()}`} />
                      </div>
                    )
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        {/* Why the first step can't be customized when it stands for several domains: each copy sets its own. */}
        {lockedStart?.label && lockedStart.hint && (
          <p id={`${ids.base}-start-hint`} className="m-0 flex items-start gap-1 text-body-sm-regular text-text-tertiary">
            <Icon name="info" size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {lockedStart.hint}
          </p>
        )}

        {movable && (
          <span id={`${ids.base}-grip-hint`} className="sr-only">
            Press space to pick up, then the up or down arrow keys to move, space to drop, escape to cancel
          </span>
        )}
        <span role="status" aria-live="polite" className="sr-only">
          {announcement}
        </span>
      </section>
    );
  },
);
HandoffFlowStepsEditor.displayName = 'HandoffFlowStepsEditor';

/** Moves the item at `from` to `to` in a copy of `list`. */
function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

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

export type { HandoffFlowStep };
