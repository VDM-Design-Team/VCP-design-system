import * as React from 'react';
import { cn } from '../../lib/cn';
import { handoffFlowBlockCause, handoffFlowBlocks, type HandoffFlowUnavailableDomains } from '../../lib/handoff-flow-route';
import { HandoffFlowRoute } from '../../atoms/handoff-flow-route';
import { Icon } from '../../atoms/icon';
import { RadioGroup } from '../../atoms/radio-group';
import { Select } from '../../atoms/select';
import { Spinner } from '../../atoms/spinner';
import { Banner } from '../banner';
import { Field } from '../field';
import { HandoffFlowJourney } from '../handoff-flow-journey';
import type { AVStatus } from '../status-tag';

/**
 * HandoffFlowChoice — whether an Added Value stays in its domain or goes through one of the domain's **flows**, and which.
 * Part of the V2 Handoff Flows feature (AV VCP-14289, audit brief ADMIN-D23-01). Two places use it: the initiator, in the AV's
 * create and edit form, and the Admin, in the accept dialog (`AcceptPendingAVModal`'s `flow`).
 *
 * - **Two answers first, then the flow.** "Keep it in Product" or "Send it through a flow": a named flow is never
 *   confused with keeping the work local (V2 had one select whose first option was "Keep it local (no flow)").
 * - **What happens next is shown before anything is confirmed**: the chosen flow's route, and the domain it goes to
 *   after this one.
 * - **The initiator's choice is the Admin's starting point.** Given `suggested`, the dialog opens on that flow and its
 *   option says who chose it. If it is no longer one of the domain's flows, nothing is chosen in its place: a warning
 *   says so, and the Admin picks another flow or keeps it in the domain. Work is never routed, or kept, silently.
 * - **Loading, no flows and failure** each say so. "Send it through a flow" is off only when the domain has no flows, or
 *   none of them can take new AVs.
 * - **A flow that can't take new AVs** (designed 7 Dec 2026): its route passes a domain in `unavailableDomains` (Handoff Flows
 *   off, or inactive). It stays in the list, but can't be chosen: "Marketing first (can't take new AVs)". No reason
 *   there: an initiator doesn't see domain settings. When none can, "Send it through a flow" is off and one line says it
 *   stays in the domain. A flow chosen before it stopped taking new AVs (the initiator's, a Draft's) shows the error at
 *   once, with the reason: "Marketing first can't take new AVs: Marketing is inactive. Choose another flow, or keep it in
 *   Product." It is not complete (`handoffFlowChoiceComplete`) until another flow or the domain is chosen.
 * - **A flow can’t be changed when editing** (decided 3 Dec 2026). A Draft's choice can; once the AV is submitted, pass
 *   `locked` and it shows the AV page's Flow card (`HandoffFlowJourney`), read-only, with one line under it: "A flow can’t be
 *   changed when editing." `flows`, `value` and `onChange` are then not used.
 *
 * It is controlled: the caller holds the value (`initialHandoffFlowChoice` gives the starting one) and checks it with
 * `handoffFlowChoiceComplete` before going on.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface HandoffFlowChoiceFlow {
  id: string;
  name: string;
  /** The route, Start step first: this domain, or (since 4.0.0) another one the work is sent to first. */
  steps: readonly string[];
}

/** Keep it in the domain, or send it through a flow (`flowId` `''` until one is chosen). */
export type HandoffFlowChoiceValue = { mode: 'local' } | { mode: 'flow'; flowId: string };

/** The flow the initiator chose, as the Admin's starting point. `name` is kept to say which, if it has gone since. */
export interface HandoffFlowChoiceSuggestion {
  flowId: string;
  name: string;
  /** Who chose it: "Ali H." */
  by: string;
}

export interface HandoffFlowChoiceProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** The AV's domain: the one its flows are assigned to. */
  domain: string;
  /** The domain's flows. */
  flows: readonly HandoffFlowChoiceFlow[];
  value: HandoffFlowChoiceValue;
  onChange: (value: HandoffFlowChoiceValue) => void;
  /** The initiator's choice, in the accept dialog. */
  suggested?: HandoffFlowChoiceSuggestion;
  /** Whether the domain's flows have loaded. */
  status?: 'ready' | 'loading' | 'error';
  onRetry?: () => void;
  /** Say what is missing: after a confirm was tried with "Send it through a flow" and no flow. */
  showRequired?: boolean;
  /** The group's name. */
  label?: React.ReactNode;
  /** Under "Send it through a flow". Defaults to what it means; the form adds that the Admin can change it. */
  flowHint?: React.ReactNode;
  /** `card` for the AV form, where it is a card of its own beside "Initiate to other Domains". */
  variant?: 'default' | 'card';
  disabled?: boolean;
  /** The AV was submitted, so its flow can't be changed: the card shows it read-only in place of the choice. */
  locked?: HandoffFlowChoiceLocked;
  /**
   * Domains where Handoff Flows is off or that are inactive, as `HandoffFlowsPage`'s: a flow through one can't take new AVs, so it is
   * listed but can't be chosen, and an error says so if it is the one chosen.
   */
  unavailableDomains?: HandoffFlowUnavailableDomains;
}

/** The AV's flow once it can't be changed: a submitted proposal, or a flow under way. Shown as `HandoffFlowJourney` shows it. */
export interface HandoffFlowChoiceLocked {
  name: string;
  /** The route, Start step first. */
  steps: readonly string[];
  /**
   * `proposed`: submitted, not accepted yet, so the AV's own domain's step (`domain`) is selected. The others: where the
   * flow is (`at`), or with `completed` its last step.
   */
  state: 'proposed' | 'in-progress' | 'paused' | 'stopped' | 'completed';
  /** Under way: the step it is at, or with `paused`/`stopped` where it waits or stopped. 0-based. */
  at?: number;
  /**
   * The status in the selected step's tooltip: the AV's own before the flow starts, that step's AV's once under way.
   * Left out, the state says it (`proposed` Pending, `paused` Backlog, `stopped` Rejected, `completed` Completed).
   */
  status?: AVStatus;
}

/** Where a choice starts: the initiator's flow if there is one, else kept in the domain. */
export function initialHandoffFlowChoice(suggested?: Pick<HandoffFlowChoiceSuggestion, 'flowId'> | null): HandoffFlowChoiceValue {
  return suggested ? { mode: 'flow', flowId: suggested.flowId } : { mode: 'local' };
}

/**
 * Whether the choice can go ahead: kept in the domain, or one of the domain's flows chosen that can take new AVs. Pass
 * `unavailableDomains` (and the flows' `steps`) to rule out a flow through a domain where Handoff Flows is off or inactive.
 */
export function handoffFlowChoiceComplete(
  value: HandoffFlowChoiceValue,
  flows: readonly (Pick<HandoffFlowChoiceFlow, 'id'> & Partial<Pick<HandoffFlowChoiceFlow, 'steps'>>)[],
  unavailableDomains: HandoffFlowUnavailableDomains = {},
): boolean {
  if (value.mode === 'local') return true;
  const flow = flows.find((f) => f.id === value.flowId);
  return !!flow && (!flow.steps || handoffFlowBlocks(flow.steps, unavailableDomains).length === 0);
}

export const HandoffFlowChoice = React.forwardRef<HTMLDivElement, HandoffFlowChoiceProps>(
  (
    {
      className,
      domain,
      flows,
      value,
      onChange,
      suggested,
      status = 'ready',
      onRetry,
      showRequired = false,
      label = 'Flow',
      flowHint,
      variant = 'default',
      disabled = false,
      locked,
      unavailableDomains = {},
      ...props
    },
    ref,
  ) => {
    if (locked) {
      /* The AV page's Flow card, read-only, and one line (decided 3 Dec 2026, FigJam AV · 12). */
      const proposal = locked.state === 'proposed';
      const selected = proposal ? locked.steps.indexOf(domain) : locked.state === 'completed' ? locked.steps.length - 1 : (locked.at ?? -1);
      return (
        <div ref={ref} className={cn('min-w-0', className)} {...props}>
          <HandoffFlowJourney
            title={label}
            flowName={locked.name}
            visits={locked.steps.map((step, i) => ({ id: String(i), domain: step, status: i === selected ? locked.status : undefined }))}
            flowStatus={locked.state}
            activeId={proposal || locked.at === undefined ? undefined : String(locked.at)}
            domain={domain}
            note="A flow can’t be changed when editing."
          />
        </div>
      );
    }
    const flowMode = value.mode === 'flow';
    const chosen = flowMode ? flows.find((f) => f.id === value.flowId) : undefined;
    const noFlows = status === 'ready' && flows.length === 0;
    const gone = !!suggested && status === 'ready' && !flows.some((f) => f.id === suggested.flowId);
    const missing = showRequired && flowMode && !chosen;
    /* Why a flow can't take new AVs: the first domain on its route where Handoff Flows is off or that is inactive. */
    const blockOf = (f: HandoffFlowChoiceFlow) => handoffFlowBlocks(f.steps, unavailableDomains)[0];
    const takesNewAVs = flows.filter((f) => !blockOf(f));
    const noneCan = status === 'ready' && flows.length > 0 && takesNewAVs.length === 0;
    const chosenBlock = chosen && blockOf(chosen);
    const flowError = missing
      ? `Choose a flow, or keep it in ${domain}.`
      : chosen && chosenBlock
        ? `${chosen.name} can’t take new AVs: ${handoffFlowBlockCause(chosenBlock)}. ${
            takesNewAVs.length > 0 ? `Choose another flow, or keep it in ${domain}.` : `Keep it in ${domain}.`
          }`
        : undefined;

    return (
      <div
        ref={ref}
        className={cn('flex min-w-0 flex-col gap-3 font-sans', variant === 'card' && 'rounded-md bg-surface-elevated p-4', className)}
        {...props}
      >
        <RadioGroup
          label={<span className={cn(variant === 'card' && 'text-title-sm-semibold')}>{label}</span>}
          value={value.mode}
          disabled={disabled}
          onChange={(mode) => onChange(mode === 'flow' ? { mode: 'flow', flowId: flowMode ? value.flowId : '' } : { mode: 'local' })}
          options={[
            { value: 'local', label: `Keep it in ${domain}`, hint: `Only ${domain} works on it.` },
            {
              value: 'flow',
              label: 'Send it through a flow',
              hint: noFlows ? `${domain} has no flows yet.` : (flowHint ?? `The flow’s domains work on it, one after another.`),
              disabled: (noFlows || noneCan) && !flowMode,
            },
          ]}
        />

        {noneCan && !flowMode && (
          <p className="m-0 flex items-start gap-1 pl-7 text-body-sm-regular text-text-secondary">
            <Icon name="info" size={16} className="mt-0.5 shrink-0 text-text-tertiary" aria-hidden="true" />
            <span>
              None of {domain}’s flows can take new AVs right now, so it stays in {domain}.
            </span>
          </p>
        )}

        {flowMode && (
          /* Under its answer, in line with the answers' text. */
          <div className="flex min-w-0 flex-col gap-3 pl-7">
            {status === 'loading' && <Spinner size="sm" showLabel label={`Loading ${domain}’s flows`} className="text-text-secondary" />}

            {status === 'error' && (
              <Banner tone="critical" title="Handoff Flows couldn’t load" actionLabel={onRetry ? 'Retry' : undefined} onAction={onRetry}>
                No flow can be chosen until they do. Retry, or keep it in {domain}.
              </Banner>
            )}

            {status === 'ready' && (
              <>
                {gone && !chosen && suggested && (
                  <Banner tone="warning" title={`The flow ${suggested.by} chose is no longer offered`}>
                    “{suggested.name}” isn’t one of {domain}’s flows any more. Choose another, or keep it in {domain}.
                  </Banner>
                )}
                <Field label="Which flow" required error={flowError}>
                  <Select
                    placeholder="Choose a flow"
                    value={chosen ? chosen.id : ''}
                    disabled={disabled}
                    onChange={(flowId) => onChange({ mode: 'flow', flowId })}
                    options={flows.map((f) =>
                      /* A flow that can't be chosen says only that: who chose it is moot, and a longer label is cut off. */
                      blockOf(f)
                        ? { value: f.id, label: `${f.name} (can’t take new AVs)`, disabled: true }
                        : { value: f.id, label: suggested?.flowId === f.id ? `${f.name} (chosen by ${suggested.by})` : f.name },
                    )}
                    className="w-full"
                  />
                </Field>
                {chosen && !chosenBlock && (
                  /* Where it goes next; not for a flow it can't go through. */
                  <div className="flex flex-col gap-2 rounded-md border border-stroke-subtle bg-surface-neutral-faint p-3">
                    <HandoffFlowRoute steps={chosen.steps} size="sm" emphasizeFirst label={`Route of ${chosen.name}`} />
                    {chosen.steps[0] !== domain ? (
                      /* A flow that starts at another domain: the work goes there first (decided 2 Dec 2026). */
                      <p className="m-0 text-body-sm-regular text-text-secondary">
                        It goes to <span className="text-body-sm-medium text-text-primary">{chosen.steps[0]}</span> first, whose Admin accepts
                        it, assigns it and sets its dates.
                      </p>
                    ) : (
                      chosen.steps.length > 1 && (
                        <p className="m-0 text-body-sm-regular text-text-secondary">
                          After {chosen.steps[0]}’s part it goes to <span className="text-body-sm-medium text-text-primary">{chosen.steps[1]}</span>, whose
                          Admin accepts it, assigns it and sets its dates.
                        </p>
                      )
                    )}
                  </div>
                )}
              </>
            )}

            {missing && status !== 'ready' && (
              <p role="alert" className="m-0 text-caption-md-medium text-accent-critical-outline-content-default">
                Choose a flow once they load, or keep it in {domain}.
              </p>
            )}
          </div>
        )}
      </div>
    );
  },
);
HandoffFlowChoice.displayName = 'HandoffFlowChoice';
