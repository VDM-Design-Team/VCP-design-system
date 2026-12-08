import * as React from 'react';
import { cn } from '../../lib/cn';
import { Pagination } from '../../atoms/pagination';

/**
 * HandoffFlowAVList — the AVs a flow is in use on: each one's ID, its title (a link to the AV) and where it is, five at a time,
 * then how to take one off the flow. What "3 AVs" opens in Edit Flow's locked Steps card and in "You can't delete this
 * flow". Part of the V2 Handoff Flows feature (AV VCP-14289), designed 7 Dec 2026 (Figma: VCP Pages - Flows, 02b and 02f).
 *
 * - **In use = proposed or under way.** An AV that proposed the flow (Pending, Backlog or Rejected, not accepted yet) or
 *   is on it. Drafts, completed and stopped flows don't count: the caller leaves them out.
 * - **Under way first, furthest along first, then proposed.** The list sorts itself, so every place shows the same order.
 * - **Five at a time.** More than five pages with the compact `Pagination` (Figma's Tiny); five or fewer, none.
 * - **Each title is a link** to the AV page of the flow's own domain, where ⋮ → Remove from flow is.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface HandoffFlowAV {
  /** The AV's ID, "VCP-1206": shown before the title. */
  id: string;
  title: string;
  /** The AV page of the flow's own domain. */
  href: string;
  /** `under-way`: the flow has started. `proposed`: it was proposed and not accepted yet (Pending, Backlog or Rejected). */
  state: 'under-way' | 'proposed';
  /** Under way: the domain the flow is at. Proposed: the AV's own domain. */
  domain: string;
  /** The AV's status there: "In Progress", "Pending", a domain's own stage. */
  status: string;
  /** Under way: the step the flow is at, 0-based. Sorts the furthest along first. */
  step?: number;
}

export interface HandoffFlowAVListProps extends React.HTMLAttributes<HTMLDivElement> {
  avs: readonly HandoffFlowAV[];
  /** AVs per page. */
  pageSize?: number;
  /** Under the list: how to take an AV off the flow. `null` for none. */
  hint?: React.ReactNode;
  /** The list's accessible name. */
  label?: string;
}

/** "Under way · at Development, In Progress", "Proposed · Pending in Product". */
export const whereHandoffFlowAVIs = (av: HandoffFlowAV) =>
  av.state === 'under-way' ? `Under way · at ${av.domain}, ${av.status}` : `Proposed · ${av.status} in ${av.domain}`;

/** Under way first, furthest along first; then proposed. Ties keep the caller's order. */
export function sortHandoffFlowAVs(avs: readonly HandoffFlowAV[]): HandoffFlowAV[] {
  const rank = (av: HandoffFlowAV) => (av.state === 'under-way' ? 0 : 1);
  return avs
    .map((av, i) => ({ av, i }))
    .sort((a, b) => rank(a.av) - rank(b.av) || (b.av.step ?? -1) - (a.av.step ?? -1) || a.i - b.i)
    .map(({ av }) => av);
}

const DEFAULT_HINT = (
  <>
    Open an AV, then <span aria-hidden="true">⋮ →</span>
    <span className="sr-only">in its options menu choose</span> Remove from flow.
  </>
);

export const HandoffFlowAVList = React.forwardRef<HTMLDivElement, HandoffFlowAVListProps>(
  ({ className, avs, pageSize = 5, hint = DEFAULT_HINT, label = 'AVs on this flow', ...props }, ref) => {
    const sorted = React.useMemo(() => sortHandoffFlowAVs(avs), [avs]);
    const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
    const [page, setPage] = React.useState(1);
    /* A shorter list (an AV was removed) never leaves the page past the end. */
    const current = Math.min(page, pageCount);
    const shown = sorted.slice((current - 1) * pageSize, current * pageSize);

    return (
      <div ref={ref} className={cn('flex min-w-0 flex-col gap-3 font-sans', className)} {...props}>
        <ul aria-label={label} className="m-0 flex list-none flex-col rounded-md border border-stroke-default p-0">
          {shown.map((av, i) => (
            <li key={av.id} className={cn('flex min-w-0 flex-col gap-0.5 px-4 py-3', i > 0 && 'border-t border-stroke-default')}>
              <span className="flex min-w-0 items-baseline gap-2">
                <span className="shrink-0 text-caption-md-regular text-text-tertiary">{av.id}</span>
                <a
                  href={av.href}
                  className="min-w-0 truncate rounded-sm text-body-md-medium text-text-link-default underline underline-offset-4 hover:text-text-link-hover hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused active:text-text-link-pressed"
                >
                  {av.title}
                </a>
              </span>
              <span className="text-caption-md-regular text-text-secondary">{whereHandoffFlowAVIs(av)}</span>
            </li>
          ))}
        </ul>
        {pageCount > 1 && (
          <Pagination variant="compact" page={current} pageCount={pageCount} onChange={setPage} className="justify-center" />
        )}
        {hint !== null && <p className="m-0 text-body-sm-regular text-text-secondary">{hint}</p>}
      </div>
    );
  },
);
HandoffFlowAVList.displayName = 'HandoffFlowAVList';

export interface HandoffFlowAVListToggleProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** How many AVs use the flow: the button reads "3 AVs". */
  count: number;
  /** Whether the list is open. */
  expanded: boolean;
  /** The `id` of the `HandoffFlowAVList` it opens. */
  controls: string;
}

/**
 * The "3 AVs" in a sentence that opens and closes the `HandoffFlowAVList` under it: a button that reads as a link, so the
 * sentence stays one sentence.
 */
export const HandoffFlowAVListToggle = React.forwardRef<HTMLButtonElement, HandoffFlowAVListToggleProps>(
  ({ className, count, expanded, controls, ...props }, ref) => (
    <button
      ref={ref}
      type="button"
      aria-expanded={expanded}
      aria-controls={controls}
      className={cn(
        'rounded-sm text-text-link-default underline underline-offset-4 hover:text-text-link-hover hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused active:text-text-link-pressed',
        className,
      )}
      {...props}
    >
      {count} {count === 1 ? 'AV' : 'AVs'}
    </button>
  ),
);
HandoffFlowAVListToggle.displayName = 'HandoffFlowAVListToggle';
