import * as React from 'react';
import { cn } from '../../lib/cn';
import { useDateFormat } from '../../lib/format-date';
import { Avatar } from '../../atoms/avatar';
import { FlowRoute } from '../../atoms/flow-route';
import { Icon } from '../../atoms/icon';
import { Skeleton } from '../../atoms/skeleton';
import { Tag } from '../../atoms/tag';
import { Banner } from '../banner';
import { StatusTag, type AVStatus } from '../status-tag';

/**
 * FlowJourney — where an Added Value that goes through a **flow** stands: every visit of the route in order, each with
 * its own status, assignee, dates and points, and the whole flow's progress above them. On the AV page, in the right
 * column. Part of the V2 Flows feature (AV VCP-14289, audit brief ADMIN-D34-01).
 *
 * Each visit is a domain's own piece of work, with its own status. Three things are kept apart, because V2 blurred them:
 *
 * - **The visit you are viewing** (this page's) and **the visit the flow is at now** can differ. Each is labelled in
 *   words, "You’re viewing this" and "Now here", not by colour alone.
 * - **A domain's part done is not the flow done.** When the viewed visit is Completed and the flow carries on, it says
 *   so: "Product’s part is completed. The flow carries on in Development."
 * - **The whole flow is completed only when the caller says so** (`flowStatus="completed"`, from the flow's own record).
 *   It is never worked out from the visits' statuses.
 *
 * A domain that comes back is its own visit, numbered by its place in the route. A visit the flow hasn't reached says
 * "Not reached yet" and shows no details; a reached visit with a value missing says "Not set", which is never 0.
 *
 * **Before the AV is accepted** (`flowStatus="proposed"`) the flow is only the initiator's choice: the card says who
 * chose it and that the Admin of the AV's own domain (`domain`) decides when accepting it, and shows the route
 * (`FlowRoute`), with no progress. A route that starts at another domain says so: "It goes to Design (BESA) first."
 *
 * **Around that proposal** (decided 3 Dec 2026, FigJam AV · 12): a Draft's flow is only `chosen`, not proposed yet. An
 * AV moved to the Backlog (`proposed-backlog`) or rejected (`proposed-rejected`) before it was accepted keeps its flow
 * as proposed, not started: the card says why and who decides when it comes back.
 *
 * **A flow that stopped** (`flowStatus="stopped"`, from the flow's record: a domain's Admin rejected its visit) says where
 * it stopped, `activeId` being that visit, labelled "Stopped here". The visits after it say "Not reached": the flow
 * won't get there unless it is reopened. Nobody stops a flow on purpose (decided 3 Dec 2026).
 *
 * **A flow that waits** (`flowStatus="paused"`: its AV was moved to the Backlog mid-flow) says where it waits,
 * `activeId` being that visit, labelled "Paused here", and that it carries on when the AV is moved out.
 *
 * **The step's own stages.** A flow can leave some of a domain's stages out at a step (the flow editor's Customize).
 * The viewed visit then lists the stages it goes through (`stages`) and the ones left out (`leftOut`).
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface FlowJourneyVisit {
  id: string;
  domain: string;
  /** The visit's own status. Leave it out for a visit the flow hasn't reached. */
  status?: AVStatus;
  assignee?: { name: string; src?: string };
  /** ISO dates. */
  start?: string;
  due?: string;
  /** `0` is shown as 0; leave it out when none are set. */
  points?: number;
  /** The visit's own AV page. */
  href?: string;
  /**
   * The stages this step goes through, in order, when the flow customized them ("Pending", "In Progress", …). Shown on
   * the visit you are viewing only.
   */
  stages?: readonly string[];
  /** With `stages`: the domain's stages this step leaves out ("For QA", "In QA"). */
  leftOut?: readonly string[];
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

export interface FlowJourneyProps extends React.HTMLAttributes<HTMLElement> {
  /** The flow's name. */
  flowName: string;
  /** Every visit of the route, in order. */
  visits: readonly FlowJourneyVisit[];
  /** The visit this page is. */
  viewedId?: string;
  /**
   * The visit the flow is at now, or with `stopped` where it stopped, or with `paused` where it waits. Leave it out once
   * the flow is completed, and before it starts.
   */
  activeId?: string;
  /**
   * The flow's own state. Before it starts, the route only, no progress:
   * - `chosen`: on a Draft, not proposed yet;
   * - `proposed`: submitted, not accepted yet;
   * - `proposed-backlog` / `proposed-rejected`: still proposed, its AV moved to the Backlog or rejected before it was
   *   accepted.
   *
   * Under way: `in-progress`; `paused`, waiting at `activeId` while its AV is in the Backlog; `stopped`, it won't go on
   * from `activeId` (its domain rejected it). `completed` only when the flow's record says the whole flow is done.
   */
  flowStatus?: FlowJourneyStatus;
  /** Before it starts: who chose it, "Eve Kestrel". */
  proposedBy?: string;
  /**
   * Before it starts: the AV's own domain, the one the flow is assigned to, whose Admin decides when accepting it. Since
   * 4.0.0 a route can start at another domain, so pass it. Left out, the route's first step is taken.
   */
  domain?: string;
  status?: 'ready' | 'loading' | 'error';
  onRetry?: () => void;
  /** The card's `h2`. */
  title?: string;
}

export const FlowJourney = React.forwardRef<HTMLElement, FlowJourneyProps>(
  (
    { className, flowName, visits, viewedId, activeId, flowStatus, proposedBy, domain, status = 'ready', onRetry, title = 'Flow', ...props },
    ref,
  ) => {
    const headingId = React.useId();
    const { format } = useDateFormat();
    const completed = flowStatus === 'completed';
    /* Before the flow starts, every state shows the route only. */
    const chosen = flowStatus === 'chosen';
    const inBacklog = flowStatus === 'proposed-backlog';
    const wasRejected = flowStatus === 'proposed-rejected';
    const proposed = flowStatus === 'proposed' || chosen || inBacklog || wasRejected;
    const stopped = flowStatus === 'stopped';
    const paused = flowStatus === 'paused';
    const activeAt = completed || proposed ? -1 : visits.findIndex((v) => v.id === activeId);
    const active = activeAt >= 0 ? visits[activeAt] : undefined;
    const viewed = visits.find((v) => v.id === viewedId);
    const partDone = !completed && !!active && !!viewed && viewed.id !== active.id && viewed.status === 'Completed';

    let body: React.ReactNode;
    if (status === 'loading') {
      body = (
        <div aria-busy="true" className="flex flex-col gap-4">
          <span role="status" className="sr-only">
            Loading the journey
          </span>
          {[0, 1, 2].map((i) => (
            <div key={i} aria-hidden="true" className="flex gap-3">
              <Skeleton width={24} height={24} radius="pill" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton width={120} textStyle="body-sm" />
                <Skeleton width={200} textStyle="body-sm" />
              </div>
            </div>
          ))}
        </div>
      );
    } else if (status === 'error') {
      body = (
        <Banner tone="critical" title="The journey couldn’t load" actionLabel={onRetry ? 'Retry' : undefined} onAction={onRetry}>
          The flow itself is unaffected.
        </Banner>
      );
    } else if (proposed) {
      /* Nothing is under way yet: no visits, no statuses, only the route that was chosen. The AV's own domain decides;
         the route may start elsewhere (4.0.0), and then the work goes there first, as FlowChoice says. */
      const start = visits[0]?.domain;
      const decides = domain ?? start;
      body = chosen ? (
        <>
          <p className="m-0 text-body-sm-regular text-text-secondary">
            <span className="text-body-sm-semibold text-text-primary">Chosen</span>
            {proposedBy ? ` by ${proposedBy}` : ''}, not proposed yet. When the AV is submitted, {decides ?? 'its domain'}’s Admin sees it and decides.
          </p>
          <FlowRoute steps={visits.map((v) => v.domain)} emphasizeFirst label={`Route of ${flowName}`} />
        </>
      ) : inBacklog || wasRejected ? (
        /* The choice stays with an AV moved to the Backlog or rejected before it was accepted (decided 3 Dec 2026). */
        <>
          <p className="m-0 text-body-sm-regular text-text-secondary">
            <span className="text-body-sm-semibold text-text-primary">Proposed</span>
            {proposedBy ? ` by ${proposedBy}` : ''}, not started:{' '}
            {inBacklog
              ? `the AV is in the Backlog. When it is moved to Pending, ${decides ?? 'its domain'}’s Admin decides when accepting it.`
              : `the AV was rejected before it was accepted. If it is reopened, ${decides ?? 'its domain'}’s Admin decides again.`}
          </p>
          <FlowRoute steps={visits.map((v) => v.domain)} emphasizeFirst label={`Route of ${flowName}`} />
        </>
      ) : (
        <>
          <p className="m-0 text-body-sm-regular text-text-secondary">
            <span className="text-body-sm-semibold text-text-primary">Proposed</span>
            {proposedBy ? ` by ${proposedBy}` : ''}.{decides ? ` ${decides}’s Admin decides when accepting it, and can change it.` : ''}
            {start && decides && start !== decides && (
              <>
                {' '}
                It goes to <span className="text-body-sm-medium text-text-primary">{start}</span> first.
              </>
            )}
          </p>
          <FlowRoute steps={visits.map((v) => v.domain)} emphasizeFirst label={`Route of ${flowName}`} />
        </>
      );
    } else {
      body = (
        <>
          <p className="m-0 flex items-start gap-2 text-body-sm-regular text-text-secondary">
            {completed ? (
              <>
                <Icon name="check-circle-fill" size={20} aria-hidden="true" className="shrink-0 text-accent-success-outline-content-default" />
                <span>
                  <span className="text-body-sm-semibold text-text-primary">Flow completed.</span> Every domain’s part is done.
                </span>
              </>
            ) : stopped && active ? (
              <>
                <Icon name="x-circle-fill" size={20} aria-hidden="true" className="shrink-0 text-accent-critical-outline-content-default" />
                <span>
                  <span className="text-body-sm-semibold text-text-primary">Flow stopped</span> at {active.domain}, step {activeAt + 1} of{' '}
                  {visits.length}.
                </span>
              </>
            ) : paused && active ? (
              <span>
                <span className="text-body-sm-semibold text-text-primary">Paused</span> at {active.domain}, step {activeAt + 1} of {visits.length}:{' '}
                {active.domain}’s AV is in the Backlog. The flow carries on when it is moved out.
              </span>
            ) : active ? (
              <span>
                <span className="text-body-sm-semibold text-text-primary">In progress:</span> now at {active.domain}, step {activeAt + 1} of {visits.length}.
              </span>
            ) : (
              <span>{visits.length} steps.</span>
            )}
          </p>
          {partDone && viewed && active && (
            <p className="m-0 rounded-md bg-surface-neutral-faint px-3 py-2 text-body-sm-regular text-text-secondary">
              {viewed.domain}’s part is completed.{' '}
              {stopped
                ? `The flow stopped at ${active.domain}.`
                : paused
                  ? `The flow is paused at ${active.domain}.`
                  : `The flow carries on in ${active.domain}.`}
            </p>
          )}

          <ol aria-label={`Journey of ${flowName}`} className="m-0 flex list-none flex-col p-0">
            {visits.map((visit, i) => {
              const n = i + 1;
              const last = i === visits.length - 1;
              const isActive = visit.id === active?.id;
              const isViewed = visit.id === viewedId;
              const done = visit.status === 'Completed';
              const reached = !!visit.status;
              const name = (
                <>
                  <span className="sr-only">Step {n}: </span>
                  {visit.domain}
                </>
              );
              return (
                <li key={visit.id} className="flex gap-3">
                  {/* The marker and the line down to the next one. */}
                  <span aria-hidden="true" className="flex w-6 shrink-0 flex-col items-center">
                    <span
                      className={cn(
                        'flex size-6 shrink-0 items-center justify-center rounded-pill text-caption-md-semibold',
                        done
                          ? 'bg-accent-success-tonal-surface-default text-accent-success-tonal-content-default'
                          : isActive && stopped
                            ? 'bg-accent-critical-tonal-surface-default text-accent-critical-tonal-content-default'
                            : isActive
                            ? 'bg-action-primary-surface-default text-action-primary-content-default'
                            : 'border border-stroke-default bg-surface-elevated text-text-tertiary',
                      )}
                    >
                      {done ? <Icon name="check" size={12} /> : n}
                    </span>
                    {!last && <span className="mt-1 w-px flex-1 bg-stroke-subtle" />}
                  </span>

                  <div
                    className={cn(
                      'flex min-w-0 flex-1 flex-col gap-1.5 rounded-md px-3 py-2',
                      !last && 'mb-3',
                      /* The page's own visit is tinted as well as labelled. */
                      isViewed && 'bg-surface-brand-faint',
                    )}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 text-body-sm-semibold text-text-primary">
                        {visit.href && !isViewed ? (
                          <a
                            href={visit.href}
                            /* The link colour at rest, so a step that opens its AV can be told from one that doesn't. */
                            className="rounded-sm text-text-link-default underline-offset-2 hover:text-text-link-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused"
                          >
                            {name}
                          </a>
                        ) : (
                          name
                        )}
                      </span>
                      {reached ? (
                        <StatusTag className="shrink-0" status={visit.status as AVStatus} />
                      ) : (
                        /* After a stop the flow won't get there, so not "yet". */
                        <span className="shrink-0 text-caption-md-medium text-text-tertiary">{stopped ? 'Not reached' : 'Not reached yet'}</span>
                      )}
                    </div>

                    {(isViewed || isActive) && (
                      <div className="flex flex-wrap gap-1">
                        {isViewed && (
                          /* Never tonal: a tonal tag would vanish into the viewed row's brand tint. */
                          <Tag size="xs" variant="outline" tone="brand">
                            You’re viewing this
                          </Tag>
                        )}
                        {isActive &&
                          (stopped ? (
                            <Tag size="xs" variant="filled" tone="critical">
                              Stopped here
                            </Tag>
                          ) : paused ? (
                            <Tag size="xs" variant="filled" tone="warning">
                              Paused here
                            </Tag>
                          ) : (
                            <Tag size="xs" variant="filled" tone="info">
                              Now here
                            </Tag>
                          ))}
                      </div>
                    )}

                    {reached && (
                      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 text-caption-md-regular">
                        <dt className="text-text-tertiary">Assignee</dt>
                        <dd className="m-0 flex min-w-0 items-center gap-1.5 text-text-secondary">
                          {visit.assignee ? (
                            <>
                              <Avatar size="xs" name={visit.assignee.name} src={visit.assignee.src} />
                              <span className="truncate">{visit.assignee.name}</span>
                            </>
                          ) : (
                            'Not assigned yet'
                          )}
                        </dd>
                        <dt className="text-text-tertiary">Dates</dt>
                        <dd className="m-0 text-text-secondary">
                          {/* Neither date: "Not set" once. One of them: the arrow stays, so it says which end is missing. */}
                          {visit.start || visit.due ? (
                            <>
                              {visit.start ? format(visit.start) : 'Not set'}
                              <span aria-hidden="true"> → </span>
                              <span className="sr-only"> to </span>
                              {visit.due ? format(visit.due) : 'Not set'}
                            </>
                          ) : (
                            'Not set'
                          )}
                        </dd>
                        <dt className="text-text-tertiary">Points</dt>
                        <dd className="m-0 text-text-secondary">{visit.points === undefined ? 'Not set' : `${visit.points} ${visit.points === 1 ? 'pt' : 'pts'}`}</dd>
                      </dl>
                    )}
                    {isViewed && visit.stages && visit.stages.length > 0 && (
                      /* The step's own stages, when the flow customized them. */
                      <div className="mt-1 flex flex-col gap-1.5 border-t border-stroke-subtle pt-2">
                        <span className="text-caption-md-medium text-text-tertiary">Stages at this step</span>
                        <FlowRoute steps={visit.stages} size="sm" label={`Stages of ${visit.domain} at step ${n}`} />
                        {visit.leftOut && visit.leftOut.length > 0 && (
                          <span className="text-caption-md-regular text-text-secondary">
                            {visit.leftOut.length === 1 ? '1 stage left out' : `${visit.leftOut.length} stages left out`}: {visit.leftOut.join(', ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      );
    }

    return (
      <section
        ref={ref}
        aria-labelledby={headingId}
        className={cn('flex min-w-0 flex-col gap-4 rounded-md bg-surface-elevated p-6 font-sans', className)}
        {...props}
      >
        <div className="flex items-start gap-2">
          <Icon name="git-branch" size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-text-secondary" />
          <div className="flex min-w-0 flex-col">
            <h2 id={headingId} className="m-0 text-title-sm-semibold text-text-primary">
              {title}
            </h2>
            <p className="m-0 text-body-sm-regular text-text-secondary">{flowName}</p>
          </div>
        </div>
        {body}
      </section>
    );
  },
);
FlowJourney.displayName = 'FlowJourney';
