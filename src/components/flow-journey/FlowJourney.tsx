import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../../atoms/icon';
import { Skeleton } from '../../atoms/skeleton';
import { Banner } from '../banner';
import { StatusTag, type AVStatus } from '../status-tag';

/**
 * FlowJourney — the **Flow** card of an Added Value that goes through a flow: the route's domains as pills joined by
 * arrows, the step the AV is at selected, and a callout above it with the AV's status there. Nothing else: no flow name,
 * no sentences, no per-step details (Ali's redesign, drawn on FigJam AV · 12 and approved on 3 Dec 2026). On the AV page,
 * in the right column; read-only on the edit page through `FlowChoice`'s `locked`, with `note`. Part of the V2 Flows
 * feature (AV VCP-14289, audit brief ADMIN-D34-01).
 *
 * Which step is selected, and what its callout says:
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
 * (`paused` is Backlog, `stopped` Rejected, `proposed` Pending…).
 *
 * More than two steps go two to a line, so a route reads as pairs and the callout always has room above its step.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface FlowJourneyVisit {
  id: string;
  domain: string;
  /** The visit's own status: shown in the callout when this is the selected step. */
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

export type FlowJourneyStatus =
  | 'chosen'
  | 'proposed'
  | 'proposed-backlog'
  | 'proposed-rejected'
  | 'in-progress'
  | 'paused'
  | 'stopped'
  | 'completed';

export interface FlowJourneyProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** The flow's name. Not shown: it names the route for a screen reader ("Route of Build in Development"). */
  flowName: string;
  /** Every visit of the route, in order. A domain that comes back is its own visit. */
  visits: readonly FlowJourneyVisit[];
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
  flowStatus?: FlowJourneyStatus;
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
  /** @deprecated Every AV of the flow shows the same card since the Flow card redesign (4.2.0); ignored. Removed in the next major. */
  viewedId?: string;
  /** @deprecated Not shown since the Flow card redesign (4.2.0); ignored. Removed in the next major. */
  proposedBy?: string;
}

/** The status a selected step shows when its visit has none: the flow's state says it. */
const STATE_STATUS: Partial<Record<FlowJourneyStatus, AVStatus>> = {
  chosen: 'Draft',
  proposed: 'Pending',
  'proposed-backlog': 'Backlog',
  'proposed-rejected': 'Rejected',
  paused: 'Backlog',
  stopped: 'Rejected',
  completed: 'Completed',
};

/** What a screen reader hears before the callout's status: the words the picture leaves out. */
const HERE: Partial<Record<FlowJourneyStatus, string>> = {
  paused: 'paused here',
  stopped: 'stopped here',
  completed: 'finished here',
};

export const FlowJourney = React.forwardRef<HTMLElement, FlowJourneyProps>(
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

    let body: React.ReactNode;
    if (status === 'loading') {
      body = (
        <div aria-busy="true" className="pt-10">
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
        /* items-end: the selected step's line grows by the callout's room above it, and every pill keeps one baseline.
           The lines are spaced by each step's own margin, not a row gap, so the hidden break adds no extra space and
           every line is the same distance apart. */
        <ol aria-label={`Route of ${flowName}`} className="mx-0 -my-1 flex list-none flex-wrap items-end gap-x-2 p-0">
          {visits.map((visit, i) => {
            const here = i === at;
            return (
              // Visits repeat by design (a return visit), so the index is part of the key.
              <React.Fragment key={`${i}-${visit.id}`}>
                {/* Two steps to a line (Ali, 3 Dec 2026). The break is hidden, so the list counts only the steps. */}
                {i > 0 && i % 2 === 0 && <li aria-hidden="true" role="presentation" className="h-0 basis-full" />}
                {/* The callout's room: on the first line it may reach into the gap under the title, as drawn; on a later
                    line all of it, so it keeps clear of the steps above. */}
                <li className={cn('my-1 flex items-center gap-2', here && atStatus && (i < 2 ? 'pt-10' : 'pt-12'))} aria-current={here ? 'step' : undefined}>
                  {i > 0 && <Icon name="arrow-right" size={16} aria-hidden="true" className="shrink-0 text-text-tertiary" />}
                  <span className="relative">
                    <span
                      className={cn(
                        'inline-flex h-8 items-center whitespace-nowrap rounded-pill border px-3 text-label-sm-medium',
                        here
                          ? 'border-transparent bg-action-primary-surface-default text-action-primary-content-default'
                          : 'border-stroke-default bg-surface-elevated text-text-secondary',
                      )}
                    >
                      {visit.domain}
                    </span>
                    {here && atStatus && (
                      /* The callout, above the step and pointing at it. After the name in the reading order. */
                      <span className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-sm border border-stroke-default bg-surface-elevated p-1 shadow-menu">
                        <span className="sr-only">, {HERE[flowStatus] ?? 'now here'}: </span>
                        {/* `sm`: the callout sits above a 32 pill, so it stays the smaller of the two (Ali, 3 Dec 2026). */}
                        <StatusTag status={atStatus} size="sm" />
                        <span
                          aria-hidden="true"
                          className="absolute left-1/2 top-full -mt-1 size-2 -translate-x-1/2 rotate-45 border-b border-r border-stroke-default bg-surface-elevated"
                        />
                      </span>
                    )}
                  </span>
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
        {note && status === 'ready' && <p className="m-0 text-body-sm-regular text-text-secondary">{note}</p>}
      </section>
    );
  },
);
FlowJourney.displayName = 'FlowJourney';
