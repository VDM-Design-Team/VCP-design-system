import * as React from 'react';
import { cn } from '../../lib/cn';
import { FlowRoute } from '../../atoms/flow-route';
import { RadioGroup } from '../../atoms/radio-group';
import { Select } from '../../atoms/select';
import { Spinner } from '../../atoms/spinner';
import { Banner } from '../banner';
import { Field } from '../field';

/**
 * FlowChoice — whether an Added Value stays in its domain or goes through one of the domain's **flows**, and which.
 * Part of the V2 Flows feature (AV VCP-14289, audit brief ADMIN-D23-01). Two places use it: the initiator, in the AV's
 * create and edit form, and the Admin, in the accept dialog (`AcceptPendingAVModal`'s `flow`).
 *
 * - **Two answers first, then the flow.** "Keep it in Product" or "Send it through a flow": a named flow is never
 *   confused with keeping the work local (V2 had one select whose first option was "Keep it local (no flow)").
 * - **What happens next is shown before anything is confirmed**: the chosen flow's route, and the domain it goes to
 *   after this one.
 * - **The initiator's choice is the Admin's starting point.** Given `suggested`, the dialog opens on that flow and its
 *   option says who chose it. If it is no longer one of the domain's flows, nothing is chosen in its place: a warning
 *   says so, and the Admin picks another flow or keeps it in the domain. Work is never routed, or kept, silently.
 * - **Loading, no flows and failure** each say so. "Send it through a flow" is off only when the domain has no flows.
 * - **A flow can’t be changed when editing** (decided 3 Dec 2026). A Draft's choice can; once the AV is submitted, pass
 *   `locked` and the card shows the flow read-only: proposed and who chose it, or where it is now. `flows`, `value` and
 *   `onChange` are then not used.
 *
 * It is controlled: the caller holds the value (`initialFlowChoice` gives the starting one) and checks it with
 * `flowChoiceComplete` before going on.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface FlowChoiceFlow {
  id: string;
  name: string;
  /** The route, Start step first: this domain, or (since 4.0.0) another one the work is sent to first. */
  steps: readonly string[];
}

/** Keep it in the domain, or send it through a flow (`flowId` `''` until one is chosen). */
export type FlowChoiceValue = { mode: 'local' } | { mode: 'flow'; flowId: string };

/** The flow the initiator chose, as the Admin's starting point. `name` is kept to say which, if it has gone since. */
export interface FlowChoiceSuggestion {
  flowId: string;
  name: string;
  /** Who chose it: "Ali H." */
  by: string;
}

export interface FlowChoiceProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** The AV's domain: the one its flows are assigned to. */
  domain: string;
  /** The domain's flows. */
  flows: readonly FlowChoiceFlow[];
  value: FlowChoiceValue;
  onChange: (value: FlowChoiceValue) => void;
  /** The initiator's choice, in the accept dialog. */
  suggested?: FlowChoiceSuggestion;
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
  locked?: FlowChoiceLocked;
}

/** The AV's flow once it can't be changed: a submitted proposal, or a flow under way. */
export interface FlowChoiceLocked {
  name: string;
  /** The route, Start step first. */
  steps: readonly string[];
  /** `proposed`: submitted, not accepted yet. The others: where the flow is, as `FlowJourney` says it. */
  state: 'proposed' | 'in-progress' | 'paused' | 'stopped' | 'completed';
  /** With `proposed`: who chose it, "Eve Kestrel". */
  proposedBy?: string;
  /** Under way: the step it is at, or with `paused`/`stopped` where it waits or stopped. 0-based. */
  at?: number;
}

/** Where a choice starts: the initiator's flow if there is one, else kept in the domain. */
export function initialFlowChoice(suggested?: Pick<FlowChoiceSuggestion, 'flowId'> | null): FlowChoiceValue {
  return suggested ? { mode: 'flow', flowId: suggested.flowId } : { mode: 'local' };
}

/** Whether the choice can go ahead: kept in the domain, or one of the domain's flows chosen. */
export function flowChoiceComplete(value: FlowChoiceValue, flows: readonly Pick<FlowChoiceFlow, 'id'>[]): boolean {
  return value.mode === 'local' || flows.some((f) => f.id === value.flowId);
}

export const FlowChoice = React.forwardRef<HTMLDivElement, FlowChoiceProps>(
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
      ...props
    },
    ref,
  ) => {
    const lockedLabelId = React.useId();
    if (locked) {
      const step = locked.at === undefined ? undefined : locked.steps[locked.at];
      const where =
        locked.state === 'completed'
          ? 'The flow is completed.'
          : step === undefined
            ? ''
            : `${locked.state === 'stopped' ? 'It stopped at' : locked.state === 'paused' ? 'Paused at' : 'Now at'} ${step}, step ${(locked.at ?? 0) + 1} of ${locked.steps.length}.`;
      const proposal = locked.state === 'proposed';
      return (
        <div
          ref={ref}
          role="group"
          aria-labelledby={lockedLabelId}
          className={cn('flex min-w-0 flex-col gap-3 font-sans', variant === 'card' && 'rounded-md bg-surface-elevated p-4', className)}
          {...props}
        >
          <span id={lockedLabelId} className={cn('text-label-md-medium text-text-primary', variant === 'card' && 'text-title-sm-semibold')}>
            {label}
          </span>
          <div className="flex flex-col gap-2 rounded-md border border-stroke-subtle bg-surface-neutral-faint p-3">
            <p className="m-0 text-body-sm-regular text-text-secondary">
              {proposal ? (
                <>
                  <span className="text-body-sm-semibold text-text-primary">{locked.name}</span>
                  {locked.proposedBy ? `, proposed by ${locked.proposedBy}.` : ', proposed.'}
                </>
              ) : (
                <>
                  On <span className="text-body-sm-semibold text-text-primary">{locked.name}</span>.{where && ` ${where}`}
                </>
              )}
            </p>
            <FlowRoute steps={locked.steps} size="sm" emphasizeFirst={proposal} label={`Route of ${locked.name}`} />
            <p className="m-0 text-caption-md-regular text-text-tertiary">
              {proposal ? `A flow can’t be changed when editing. ${domain}’s Admin decides when accepting it.` : 'A flow can’t be changed when editing.'}
            </p>
          </div>
        </div>
      );
    }
    const flowMode = value.mode === 'flow';
    const chosen = flowMode ? flows.find((f) => f.id === value.flowId) : undefined;
    const noFlows = status === 'ready' && flows.length === 0;
    const gone = !!suggested && status === 'ready' && !flows.some((f) => f.id === suggested.flowId);
    const missing = showRequired && flowMode && !chosen;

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
              disabled: noFlows && !flowMode,
            },
          ]}
        />

        {flowMode && (
          /* Under its answer, in line with the answers' text. */
          <div className="flex min-w-0 flex-col gap-3 pl-7">
            {status === 'loading' && <Spinner size="sm" showLabel label={`Loading ${domain}’s flows`} className="text-text-secondary" />}

            {status === 'error' && (
              <Banner tone="critical" title="Flows couldn’t load" actionLabel={onRetry ? 'Retry' : undefined} onAction={onRetry}>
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
                <Field label="Which flow" required error={missing ? `Choose a flow, or keep it in ${domain}.` : undefined}>
                  <Select
                    placeholder="Choose a flow"
                    value={chosen ? chosen.id : ''}
                    disabled={disabled}
                    onChange={(flowId) => onChange({ mode: 'flow', flowId })}
                    options={flows.map((f) => ({
                      value: f.id,
                      label: suggested?.flowId === f.id ? `${f.name} (chosen by ${suggested.by})` : f.name,
                    }))}
                    className="w-full"
                  />
                </Field>
                {chosen && (
                  <div className="flex flex-col gap-2 rounded-md border border-stroke-subtle bg-surface-neutral-faint p-3">
                    <FlowRoute steps={chosen.steps} size="sm" emphasizeFirst label={`Route of ${chosen.name}`} />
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
FlowChoice.displayName = 'FlowChoice';
