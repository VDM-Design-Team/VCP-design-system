import * as React from 'react';
import { cn } from '../../lib/cn';
import { handoffFlowBlockReason, handoffFlowBlocks, type HandoffFlowDomainBlock, type HandoffFlowUnavailableDomains } from '../../lib/handoff-flow-route';
import { Button } from '../../atoms/button';
import { HandoffFlowRoute } from '../../atoms/handoff-flow-route';
import { Icon } from '../../atoms/icon';
import { IconButton } from '../../atoms/icon-button';
import { Select } from '../../atoms/select';
import { Skeleton } from '../../atoms/skeleton';
import { Tag } from '../../atoms/tag';
import { CardHeader } from '../../components/card-header';
import { EmptyState } from '../../components/empty-state';
import type { HandoffFlowAV } from '../../components/handoff-flow-av-list';
import { Menu, type MenuItem } from '../../components/menu';

/**
 * HandoffFlowLibrary — a domain's reusable **flows** as one card: a title and what a flow is, an **Add Flow** button, then one
 * row per flow with its name, its route (`HandoffFlowRoute`) and a ⋮ menu of **Edit**, **Duplicate** and **Delete**. Part of the
 * V2 Handoff Flows feature (AV VCP-14289, audit briefs ADMIN-D32-01 and SA-D06-01).
 *
 * - **Two views, one card.** A domain's Admins see the flows assigned to their domain. A Super Admin sees every domain's,
 *   so each row carries the **domain it is assigned to** (`showOwner`) and the header a **domain filter** (`domainFilter`):
 *   two flows may share a name when they are assigned to different domains. A route can start at another domain than the
 *   one it is assigned to (since 4.0.0), so the tag is not always the route's first step.
 * - **Rights are the caller's.** The card draws Add only with `onAdd`, and a row's menu only with at least one of
 *   `onEdit` / `onDuplicate` / `onDelete` and `canManage` not `false`. A User who may open the page passes none, and sees
 *   a read-only list. The card never decides who may do what.
 * - **It is controlled and holds no data.** `status` says whether the list is `loading`, `ready` or failed (`error`,
 *   with `onRetry`). The page asks for confirmation before deleting, opens the editor, and announces the result with a
 *   toast.
 * - **A flow that can't take new AVs** (designed 7 Dec 2026): its route passes a domain in `unavailableDomains` (Handoff Flows
 *   off, or inactive). It keeps its place and its ⋯, and gets a **Can't take new AVs** tag beside its name and one line
 *   under its route per such domain: "Handoff Flows is off in Quality Assurance. AVs already under way on this flow still finish
 *   the route." or "Marketing is inactive. AVs that reach its step wait there until it is active again."
 * - **"In use on 3 AVs"** under a route (`usedBy`): AVs that proposed the flow or are on it. Such a flow keeps its steps
 *   and can't be deleted until they are removed from it (decided 7 Dec 2026); the page's dialogs list them (`usedOn`).
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface HandoffFlowLibraryFlow {
  id: string;
  /** The flow's name, as the Admin wrote it. */
  name: string;
  /** Its route: the domains in order, the Start step first. */
  steps: readonly string[];
  /** The domain it is assigned to, shown as a tag when `showOwner` is set. Flows saved before 4.0.0 have none: the first step is taken. */
  owner?: string;
  /** The stages each step leaves out, `skip[i]` for step `i`: not shown here, but kept for the editor. */
  skip?: readonly (readonly string[] | undefined)[];
  /**
   * How many AVs use this flow: proposed (Pending, Backlog or Rejected) or under way. Drafts, completed and stopped flows
   * don't count. Shown as "In use on N AVs" when above 0; such a flow keeps its steps and can't be deleted.
   */
  usedBy?: number;
  /** Those AVs, for the list "N AVs" opens in the edit and delete dialogs (`HandoffFlowsPage`). */
  usedOn?: readonly HandoffFlowAV[];
  /** `false` hides this row's menu: a flow the viewer may see but not change. */
  canManage?: boolean;
}

export interface HandoffFlowLibraryDomainFilter {
  /** The domains to filter by, in the order to list them. */
  options: readonly string[];
  /** The chosen domain, or `''` for all of them. */
  value: string;
  onChange: (value: string) => void;
  /** The "every domain" choice. */
  allLabel?: string;
}

export interface HandoffFlowLibraryProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  flows: readonly HandoffFlowLibraryFlow[];
  /** The card's `h2`. */
  title?: string;
  /** What a flow is, under the title. */
  description?: React.ReactNode;
  /** `loading` draws placeholder rows; `error` draws the failure and a Retry. */
  status?: 'ready' | 'loading' | 'error';
  /** Retry after `status="error"`. Without it there is no Retry button. */
  onRetry?: () => void;
  /** Draws **Add Flow**. Leave it out for someone who may not add. */
  onAdd?: () => void;
  addLabel?: string;
  onEdit?: (flow: HandoffFlowLibraryFlow) => void;
  onDuplicate?: (flow: HandoffFlowLibraryFlow) => void;
  onDelete?: (flow: HandoffFlowLibraryFlow) => void;
  /** Show each flow's owning domain: the Super Admin's view of every domain's flows. */
  showOwner?: boolean;
  /** Domains that can't take new AVs, and why: a flow through one is tagged, with the reason under its route. */
  unavailableDomains?: HandoffFlowUnavailableDomains;
  /** A domain filter in the header: the Super Admin's view. */
  domainFilter?: HandoffFlowLibraryDomainFilter;
}

const DEFAULT_DESCRIPTION =
  'Each flow sends an Added Value through domains in order. A domain can come back later in the route, never twice in a row.';

const avs = (n: number) => `${n} ${n === 1 ? 'AV' : 'AVs'}`;

/**
 * What it means for the AVs, after the reason: those under way carry on past Handoff Flows off, and wait at an inactive domain.
 * No number: `usedBy` counts proposed AVs too, and those can't be accepted onto the flow, so they won't finish it
 * (decided 7 Dec 2026).
 */
const blockConsequence = (reason: HandoffFlowDomainBlock, inUse: boolean) =>
  reason === 'inactive'
    ? 'AVs that reach its step wait there until it is active again.'
    : inUse
      ? 'AVs already under way on this flow still finish the route.'
      : '';

export const HandoffFlowLibrary = React.forwardRef<HTMLElement, HandoffFlowLibraryProps>(
  (
    {
      className,
      flows,
      title = 'Handoff Flows',
      description = DEFAULT_DESCRIPTION,
      status = 'ready',
      onRetry,
      onAdd,
      addLabel = 'Add Flow',
      onEdit,
      onDuplicate,
      onDelete,
      showOwner = false,
      unavailableDomains,
      domainFilter,
      ...props
    },
    ref,
  ) => {
    const headingId = React.useId();
    const manages = !!(onEdit || onDuplicate || onDelete);

    const actions = (
      <>
        {domainFilter && (
          <Select
            aria-label="Assigned domain"
            edge="neutral"
            emphasis="regular"
            value={domainFilter.value}
            onChange={domainFilter.onChange}
            options={[{ value: '', label: domainFilter.allLabel ?? 'All domains' }, ...domainFilter.options.map((d) => ({ value: d, label: d }))]}
            className="w-48"
          />
        )}
        {onAdd && (
          <Button variant="primary" iconLeft={<Icon name="plus" size={16} />} onClick={onAdd}>
            {addLabel}
          </Button>
        )}
      </>
    );

    const menuFor = (flow: HandoffFlowLibraryFlow): MenuItem[] => [
      ...(onEdit ? [{ key: 'edit', label: 'Edit', onClick: () => onEdit(flow) }] : []),
      ...(onDuplicate ? [{ key: 'duplicate', label: 'Duplicate', onClick: () => onDuplicate(flow) }] : []),
      ...(onDelete ? [{ key: 'delete', label: 'Delete', tone: 'critical' as const, icon: false as const, onClick: () => onDelete(flow) }] : []),
    ];

    let body: React.ReactNode;
    if (status === 'loading') {
      body = (
        <div aria-busy="true" className="flex flex-col">
          <span role="status" className="sr-only">
            Loading flows
          </span>
          {[0, 1, 2].map((i) => (
            <div key={i} aria-hidden="true" className="flex items-start gap-4 border-t border-stroke-subtle py-4 first:border-t-0">
              <Skeleton width={40} height={40} radius="md" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton width={180} textStyle="body-sm" />
                <Skeleton width={280} textStyle="body-sm" />
              </div>
            </div>
          ))}
        </div>
      );
    } else if (status === 'error') {
      body = (
        <EmptyState
          icon={<Icon name="warning-circle" size="lg" />}
          title="Handoff Flows couldn’t load"
          description="Nothing was changed. Check your connection and try again."
          action={
            onRetry && (
              <Button variant="secondary" onClick={onRetry}>
                Retry
              </Button>
            )
          }
        />
      );
    } else if (flows.length === 0) {
      const filtered = !!domainFilter?.value;
      body = (
        <EmptyState
          icon={<Icon name="git-branch" size="lg" />}
          title={filtered ? `No flows are assigned to ${domainFilter?.value}` : 'No flows yet'}
          description={
            filtered
              ? 'Each flow is assigned to one domain. Choose All domains to see every flow.'
              : 'A flow sends an Added Value through several domains in order. Once a flow is added, the initiator and the Admin can choose it for an AV.'
          }
          action={
            !filtered &&
            onAdd && (
              <Button variant="secondary" iconLeft={<Icon name="plus" size={16} />} onClick={onAdd}>
                {addLabel}
              </Button>
            )
          }
        />
      );
    } else {
      body = (
        <ul aria-labelledby={headingId} className="m-0 flex list-none flex-col p-0">
          {flows.map((flow) => {
            const owner = flow.owner ?? flow.steps[0];
            const blocks = handoffFlowBlocks(flow.steps, unavailableDomains);
            const items = manages && flow.canManage !== false ? menuFor(flow) : [];
            return (
              <li key={flow.id} className="flex items-start gap-4 border-t border-stroke-subtle py-4 first:border-t-0">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-brand-faint text-text-brand-medium">
                  <Icon name="git-branch" size={20} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <h3 className="m-0 min-w-0 break-words text-body-sm-semibold text-text-primary">{flow.name}</h3>
                    {showOwner && owner && (
                      <Tag size="sm" variant="tonal" tone="info">
                        <span className="sr-only">Assigned to </span>
                        {owner}
                      </Tag>
                    )}
                    {blocks.length > 0 && (
                      <Tag size="sm" variant="tonal" tone="warning">
                        Can’t take new AVs
                      </Tag>
                    )}
                  </div>
                  <HandoffFlowRoute steps={flow.steps} label={`Route of ${flow.name}`} />
                  {blocks.map((block) => (
                    <p key={block.domain} className="m-0 flex items-start gap-1 text-body-sm-regular text-text-secondary">
                      <Icon name="warning" size={16} className="mt-0.5 shrink-0 text-accent-warning-outline-content-default" aria-hidden="true" />
                      <span>
                        {[handoffFlowBlockReason(block), blockConsequence(block.reason, (flow.usedBy ?? flow.usedOn?.length ?? 0) > 0)]
                          .filter(Boolean)
                          .join(' ')}
                      </span>
                    </p>
                  ))}
                  {!!flow.usedBy && <p className="m-0 text-caption-md-regular text-text-tertiary">In use on {avs(flow.usedBy)}</p>}
                </div>
                {items.length > 0 && (
                  <Menu
                    align="right"
                    trigger={<IconButton variant="neutral-tertiary" icon="dots-three" label={`Actions for ${flow.name}`} />}
                    items={items}
                  />
                )}
              </li>
            );
          })}
        </ul>
      );
    }

    return (
      <section
        ref={ref}
        aria-labelledby={headingId}
        className={cn('flex flex-col gap-4 rounded-md bg-surface-elevated p-6 font-sans', className)}
        {...props}
      >
        <div className="flex flex-col gap-1">
          <CardHeader title={title} headingId={headingId} actions={domainFilter || onAdd ? actions : undefined} />
          {description && (
            <p className="m-0 max-w-2xl text-body-sm-regular text-text-tertiary">
              {description}
            </p>
          )}
        </div>
        {body}
      </section>
    );
  },
);
HandoffFlowLibrary.displayName = 'HandoffFlowLibrary';
