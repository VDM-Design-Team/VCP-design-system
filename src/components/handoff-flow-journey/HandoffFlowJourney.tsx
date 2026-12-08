import * as React from 'react';
import { cn } from '../../lib/cn';
import type { HandoffFlowUnavailableDomains } from '../../lib/handoff-flow-route';
import { Icon } from '../../atoms/icon';
import { Skeleton } from '../../atoms/skeleton';
import { Tooltip } from '../../atoms/tooltip';
import { Banner } from '../banner';
import { StatusTag, type AVStatus } from '../status-tag';

/**
 * HandoffFlowJourney — the **Flow** card of an Added Value that goes through a flow: the route's domains as pills joined by
 * arrows, and the step the AV is at selected, with the AV's status there in a callout on hover and focus. Nothing else:
 * no flow name, no sentences, no per-step details (Ali's redesign, drawn on FigJam AV · 12 and approved on 3 Dec 2026;
 * the status moved from a callout always above the step to hover and focus the same day, to save the card a line, and
 * on 7 Dec it went back into the callout's shape, with its pointer: `Tooltip`'s `callout`). On the AV page,
 * in the right column; read-only on the edit page through `HandoffFlowChoice`'s `locked`, with `note`. Part of the V2 Handoff Flows
 * feature (AV VCP-14289, audit brief ADMIN-D34-01).
 *
 * Which step is selected, and what its tooltip says:
 *
 * - **Under way** (`in-progress`, `paused`, `stopped`): the step the flow is at (`activeId`), with that visit's status.
 *   The same card on every AV of the flow: on an earlier step's AV, its part done, the flow's step is still the one
 *   selected (decided 3 Dec 2026).
 * - **Completed**: the last step, Completed. Only when the flow's own record says so; never worked out from the visits.
 * - **Before it starts** (`chosen`, `proposed`, `proposed-backlog`, `proposed-rejected`): the step of the AV's own
 *   domain (`domain`), where the AV is now, with its status: Draft, Pending, Backlog, Rejected. A route that starts
 *   elsewhere selects that domain's step, not the first; a domain that isn't on the route selects nothing.
 *
 * The callout holds `StatusTag`, so the status keeps its own colour. With no status given, the flow's state says it
 * (`paused` is Backlog, `stopped` Rejected, `proposed` Pending…). The selected step is a tab stop, so the keyboard opens
 * it too; a screen reader hears the status in the words after the step's name, so the callout doesn't describe it again.
 *
 * **The one line at rest** (designed 7 Dec 2026, Figma VCP Pages - Flows, 05): while the flow is under way at a domain
 * that is inactive (`unavailableDomains`), nobody on the route can move it on, so the card says so under the steps, with
 * a warning glyph: "Marketing is inactive. The flow waits there until it is active again." A domain where Handoff Flows is off
 * changes nothing here: AVs already on a flow finish it.
 *
 * More than two steps go two to a line, so a route reads as pairs.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface HandoffFlowJourneyVisit {
  id: string;
  domain: string;
  /** The visit's own status: shown in the tooltip when this is the selected step. */
  status?: AVStatus;
  /** @deprecated Not shown since the Flow card redesign (4.2.0); ignored. Removed in the next major. */
  assignee?: { name: string; src?: string };
  /** @deprecated Not shown since the Flow card redesign (4.2.0); ignored. Removed in the next major. */
  start?: string;
  /** @deprecated Not shown since the Flow card redesign (4.2.0); ignored. Removed in the next major. */
  due?: string;
  /** @deprecated Not shown since the Flow card redesign (4.2.0); ignored. Removed in the next major. */
  points?: number;
  /** @deprecated The steps are plain since the Flow card redesign (4.2.0), not links; ignored. Removed in the next major. */
  href?: string;
}

export type HandoffFlowJourneyStatus =
  | 'chosen'
  | 'proposed'
  | 'proposed-backlog'
  | 'proposed-rejected'
  | 'in-progress'
  | 'paused'
  | 'stopped'
  | 'completed';

export interface HandoffFlowJourneyProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** The flow's name. Not shown: it names the route for a screen reader ("Route of Build in Development"). */
  flowName: string;
  /** Every visit of the route, in order. A domain that comes back is its own visit. */
  visits: readonly HandoffFlowJourneyVisit[];
  /**
   * The visit the flow is at now, or with `stopped` where it stopped, or with `paused` where it waits. Leave it out once
   * the flow is completed, and before it starts.
   */
  activeId?: string;
  /**
   * The flow's own state. Before it starts (the AV's own step is selected): `chosen` on a Draft; `proposed` once
   * submitted; `proposed-backlog` / `proposed-rejected` when its AV was moved to the Backlog or rejected before it was
   * accepted. Under way (`activeId` is selected): `in-progress`; `paused` while its AV is in the Backlog; `stopped` once
   * a step is rejected. `completed` (the last step) only when the flow's record says the whole flow is done.
   */
  flowStatus?: HandoffFlowJourneyStatus;
  /**
   * Before it starts: the AV's own domain, the one the flow is assigned to. Its step is selected, since that is where the
   * AV is. Left out, the route's first step is taken.
   */
  domain?: string;
  status?: 'ready' | 'loading' | 'error';
  onRetry?: () => void;
  /** The card's `h2`. */
  title?: React.ReactNode;
  /** One line under the route: the edit page's "A flow can’t be changed when editing." */
  note?: React.ReactNode;
  /**
   * Domains where Handoff Flows is off or that are inactive, the same map as `HandoffFlowsPage`'s. While the flow is under way
   * (`in-progress` or `paused`) at an inactive one, a warning line under the steps says it waits there.
   */
  unavailableDomains?: HandoffFlowUnavailableDomains;
  /** @deprecated Every AV of the flow shows the same card since the Flow card redesign (4.2.0); ignored. Removed in the next major. */
  viewedId?: string;
  /** @deprecated Not shown since the Flow card redesign (4.2.0); ignored. Removed in the next major. */
  proposedBy?: string;
}

/** The status a selected step shows when its visit has none: the flow's state says it. */
const STATE_STATUS: Partial<Record<HandoffFlowJourneyStatus, AVStatus>> = {
  chosen: 'Draft',
  proposed: 'Pending',
  'proposed-backlog': 'Backlog',
  'proposed-rejected': 'Rejected',
  paused: 'Backlog',
  stopped: 'Rejected',
  completed: 'Completed',
};

/** What a screen reader hears before the selected step's status: the words the picture leaves out. */
const HERE: Partial<Record<HandoffFlowJourneyStatus, string>> = {
  paused: 'paused here',
  stopped: 'stopped here',
  completed: 'finished here',
};

export const HandoffFlowJourney = React.forwardRef<HTMLElement, HandoffFlowJourneyProps>(
  (
    {
      className,
      flowName,
      visits,
      activeId,
      flowStatus = 'in-progress',
      domain,
      status = 'ready',
      onRetry,
      title = 'Flow',
      note,
      unavailableDomains = {},
      // Deprecated and ignored; taken out so they don't land on the <section>.
      viewedId: _viewedId,
      proposedBy: _proposedBy,
      ...props
    },
    ref,
  ) => {
    const headingId = React.useId();
    const beforeStart = flowStatus === 'chosen' || flowStatus.startsWith('proposed');
    /* Before it starts, the AV is at its own domain's step; under way, the flow's step; completed, the last. */
    const at = beforeStart
      ? visits.findIndex((v) => v.domain === (domain ?? visits[0]?.domain))
      : flowStatus === 'completed'
        ? visits.length - 1
        : visits.findIndex((v) => v.id === activeId);
    const atStatus = at >= 0 ? (visits[at].status ?? STATE_STATUS[flowStatus]) : undefined;
    /* Under way at an inactive domain: the flow waits there (Domain settings, decision 10). */
    const waitsAt =
      (flowStatus === 'in-progress' || flowStatus === 'paused') && at >= 0 && unavailableDomains[visits[at].domain] === 'inactive'
        ? visits[at].domain
        : undefined;

    let body: React.ReactNode;
    if (status === 'loading') {
      body = (
        <div aria-busy="true">
          <span role="status" className="sr-only">
            Loading the flow
          </span>
          <span aria-hidden="true" className="flex items-center gap-2">
            <Skeleton width={112} height={32} radius="pill" />
            <Skeleton width={112} height={32} radius="pill" />
          </span>
        </div>
      );
    } else if (status === 'error') {
      body = (
        <Banner tone="critical" title="The flow couldn’t load" actionLabel={onRetry ? 'Retry' : undefined} onAction={onRetry}>
          The AV and its flow are unaffected.
        </Banner>
      );
    } else {
      body = (
        /* The lines are spaced by each step's own margin, not a row gap, so the hidden break adds no extra space and every
           line is the same distance apart. */
        <ol aria-label={`Route of ${flowName}`} className="mx-0 -my-1 flex list-none flex-wrap items-center gap-x-2 p-0">
          {visits.map((visit, i) => {
            const here = i === at;
            const pill = (
              <span
                tabIndex={here && atStatus ? 0 : undefined}
                className={cn(
                  'inline-flex h-8 items-center whitespace-nowrap rounded-pill border px-3 text-label-sm-medium',
                  here
                    ? 'border-transparent bg-action-primary-surface-default text-action-primary-content-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused'
                    : 'border-stroke-default bg-surface-elevated text-text-secondary',
                )}
              >
                {visit.domain}
              </span>
            );
            return (
              // Visits repeat by design (a return visit), so the index is part of the key.
              <React.Fragment key={`${i}-${visit.id}`}>
                {/* Two steps to a line (Ali, 3 Dec 2026). The break is hidden, so the list counts only the steps. */}
                {i > 0 && i % 2 === 0 && <li aria-hidden="true" role="presentation" className="h-0 basis-full" />}
                <li className="my-1 flex items-center gap-2" aria-current={here ? 'step' : undefined}>
                  {i > 0 && <Icon name="arrow-right" size={16} aria-hidden="true" className="shrink-0 text-text-tertiary" />}
                  {here && atStatus ? (
                    /* The status on hover and focus (Ali, 3 Dec 2026): always above the step, it took the card a line.
                       In the callout, pointing at the step (Ali, 7 Dec 2026). `sm`, smaller than the pill. Not a
                       description: the words below already say it. */
                    <Tooltip variant="callout" content={<StatusTag status={atStatus} size="sm" />} describe={false}>
                      {pill}
                    </Tooltip>
                  ) : (
                    pill
                  )}
                  {here && atStatus && (
                    <span className="sr-only">
                      , {HERE[flowStatus] ?? 'now here'}: {atStatus}
                    </span>
                  )}
                </li>
              </React.Fragment>
            );
          })}
        </ol>
      );
    }

    return (
      <section
        ref={ref}
        aria-labelledby={headingId}
        className={cn('flex min-w-0 flex-col gap-2 rounded-md bg-surface-elevated p-6 font-sans', className)}
        {...props}
      >
        <div className="flex items-center gap-2">
          <Icon name="git-branch" size={20} aria-hidden="true" className="shrink-0 text-text-secondary" />
          <h2 id={headingId} className="m-0 text-title-sm-semibold text-text-primary">
            {title}
          </h2>
        </div>
        {body}
        {waitsAt && status === 'ready' && (
          <p className="m-0 flex items-start gap-1 text-body-sm-regular text-text-secondary">
            {/* The glyph is the picture's; the words say it. `mt-0.5` sets the 16 glyph on the first line's 20. */}
            <Icon name="warning" size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-accent-warning-tonal-content-default" />
            <span>
              {waitsAt} is inactive. The flow waits there until it is active again.
            </span>
          </p>
        )}
        {note && status === 'ready' && <p className="m-0 text-body-sm-regular text-text-secondary">{note}</p>}
      </section>
    );
  },
);
HandoffFlowJourney.displayName = 'HandoffFlowJourney';
