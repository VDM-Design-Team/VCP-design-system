import * as React from 'react';
import { cn } from '../../lib/cn';
import { IconButton } from '../../atoms/icon-button';
import { PROJECT_MANAGER_AV_RIGHTS, type ProjectManagerRights } from '../../lib/project-manager-rights';
import { Menu, type MenuItem } from '../menu';

/**
 * DetailCardMenu — the ⋮ button at the head of an Added Value page, and the menu it opens:
 * Edit and Delete for an admin and for the AV's initiator, with the moves between Draft, Pending
 * and Backlog that the person's role and the AV's status allow. Read off Figma's `Detail_Card_Menu`
 * (the button) and `AV_Options_Dropdown` (the five menus); the admin's moves on a Rejected AV and on
 * one that is accepted or in progress are the live product's (decided 13 Nov 2026), which Figma does
 * not draw.
 *
 * **The component owns which actions are offered**, the way `StatusTag` owns status → tone, so no
 * page decides it again:
 *
 * | Role | Status | Menu |
 * |---|---|---|
 * | user who didn't raise it (`initiator={false}`) | any | no ⋮ at all |
 * | user | Draft | Move to Backlog · Edit · Delete |
 * | user | any other | Edit · Delete |
 * | admin | Draft | Move to Backlog · Edit · Delete |
 * | admin | Pending | Move to Backlog, Move to Draft · Edit · Delete |
 * | admin | Backlog | Move to Pending, Move to Draft · Edit · Delete |
 * | admin | Rejected | Move to Backlog, Move to Pending, Move to Draft · Edit · Delete |
 * | admin | Completed | Edit · Delete |
 * | admin | any other (Accepted, a domain step, Review) | Move to Backlog, Move to Draft · Edit · Delete |
 *
 * The moves sit above a divider, then Edit, then Delete in the critical colour. No icons: the design's menu is words only. It only reports:
 * each action's handler is the page's.
 *
 * **A user gets the menu only on an AV she raised** (decided 3 Dec 2026 with the Kanban board, K12; the AV page drawn 9 Dec,
 * Figma VCP Pages - Flows, `2425:9170`). An assignee who isn't one of its initiators gets no Edit, no Delete and no Move to
 * Backlog on a Draft, which leaves nothing, so there is no button: an empty or greyed-out ⋮ would tell her nothing. An admin's
 * menu doesn't depend on it.
 *
 * **Remove from flow** (designed 7 Dec 2026, Figma VCP Pages - Flows, 07): an admin's, after Edit and before Delete, while the AV's
 * flow is still live on it (`flow`: proposed, or under way) and it isn't a Draft. It is how an Admin frees a flow so its steps can be
 * edited or it can be deleted. The page asks first (`RemoveFromHandoffFlowModal`).
 *
 * **A Project Manager** (VCP v2, decided 9 Dec 2026) on an AV of a project they manage: `role="admin"` with
 * `projectManager={{ rights }}`. They get the Admin's items only where their rights allow (`PROJECT_MANAGER_AV_RIGHTS.menu`:
 * the moves need *Move to Backlog or Pending, reopen rejected AVs*, Edit *Edit any of the project's AVs*, Remove from flow its
 * own right, Delete *Delete AVs*), and what an initiator has on an AV she raised whatever the rights. With nothing left, no ⋮.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export type DetailCardMenuRole = 'user' | 'admin';

export interface DetailCardMenuProps {
  /** Who is looking. Admins can move an AV between Draft, Pending and Backlog, reopen a Rejected one, and park one that is in progress. */
  role?: DetailCardMenuRole;
  /**
   * The person looking raised this AV: she is its initiator, or one of them. Default `true`, the menu as before. Pass `false`
   * for a user who didn't (an assignee, say): she gets nothing, so the ⋮ isn't drawn. An admin's menu doesn't depend on it.
   * With `projectManager` the default is `false`: only a page that says so gives them an initiator's items past their rights.
   */
  initiator?: boolean;
  /** The AV's status. A user gets a move only on a Draft. An admin gets moves on everything but a Completed AV; a domain step (For QA, In QA…) counts as in progress. */
  status?: string;
  onMoveToBacklog?: () => void;
  onMoveToDraft?: () => void;
  onMoveToPending?: () => void;
  onEdit?: () => void;
  /**
   * The AV's flow is still live on it: `proposed` (Pending, Backlog or Rejected, not accepted yet) or `under-way`. Pass it only on
   * the AV of the domain the flow is assigned to; an admin then gets **Remove from flow**. Leave it out when the AV isn't on a flow,
   * or its flow is completed or stopped. A Draft never gets it: its flow is only chosen.
   */
  flow?: 'proposed' | 'under-way';
  /** Remove from flow. It only reports; the page asks first (`RemoveFromHandoffFlowModal`). */
  onRemoveFromFlow?: () => void;
  /**
   * With `role="admin"`: the viewer is a Project Manager on an AV of a project they manage, with these rights (the Permissions
   * page's). The Admin's items stay only where a right allows them; `initiator` then counts, as for a user: what she has on an AV
   * she raised stays whatever the rights.
   */
  projectManager?: { rights: ProjectManagerRights };
  onDelete?: () => void;
  /** The button's accessible name. Default "AV options". */
  label?: string;
  /**
   * The button that opens it. `header` (default): the ⋮ beside an AV page's status buttons. `row`: the ⋯ in a table row's Actions
   * column, as `AVTable` draws it (`AVListPage`'s My Values).
   */
  trigger?: 'header' | 'row';
  className?: string;
}

/** THE mapping — role and status → the moves on offer, in order. */
function movesFor(role: DetailCardMenuRole, status?: string): Array<'backlog' | 'draft' | 'pending'> {
  if (status === 'Draft') return ['backlog'];
  if (role !== 'admin') return [];
  if (status === 'Pending') return ['backlog', 'draft'];
  if (status === 'Backlog') return ['pending', 'draft'];
  /* Rejected is not final for an admin: it can be reopened (Pending), parked or sent back to its initiator as a draft. */
  if (status === 'Rejected') return ['backlog', 'pending', 'draft'];
  /* Nothing moves a finished AV. No status at all is not a status to move from either. */
  if (status === 'Completed' || !status) return [];
  /* Accepted, a domain step, Review: work in progress can be parked or sent back to Draft. */
  return ['backlog', 'draft'];
}

export const DetailCardMenu = React.forwardRef<HTMLDivElement, DetailCardMenuProps>(
  (
    {
      role = 'user',
      initiator: initiatorProp,
      status,
      onMoveToBacklog,
      onMoveToDraft,
      onMoveToPending,
      onEdit,
      flow,
      onRemoveFromFlow,
      projectManager,
      onDelete,
      label = 'AV options',
      trigger = 'header',
      className,
    },
    ref,
  ) => {
    /* Fails closed for a Project Manager: their rights decide unless the page says they raised the AV. */
    const initiator = initiatorProp ?? !(role === 'admin' && projectManager);
    /* A user's Edit, Delete and Draft move are the initiator's (decided 3 Dec 2026). Without them she has nothing here. */
    if (role !== 'admin' && !initiator) return null;

    /* An Admin has every item; a Project Manager the ones a right allows, and an initiator's own whatever the rights. */
    const pm = role === 'admin' ? projectManager : undefined;
    const allows = (item: keyof typeof PROJECT_MANAGER_AV_RIGHTS.menu) => !pm || pm.rights[PROJECT_MANAGER_AV_RIGHTS.menu[item]];
    const handlers = { backlog: onMoveToBacklog, draft: onMoveToDraft, pending: onMoveToPending };
    const labels = { backlog: 'Move to Backlog', draft: 'Move to Draft', pending: 'Move to Pending' };
    /* The three moves share one right, so they come or go together; without it an initiator keeps a user's own (a Draft's). */
    const moves = allows('backlog') ? movesFor(role, status) : initiator ? movesFor('user', status) : [];
    /* An admin's, on a live flow; a Draft's flow is only chosen, so there is nothing to remove. */
    const removable = role === 'admin' && !!flow && status !== 'Draft' && allows('remove-from-flow');
    const editable = allows('edit') || (!!pm && initiator);
    const deletable = allows('delete') || (!!pm && initiator);

    const items: MenuItem[] = [
      ...moves.map((move) => ({ key: move, label: labels[move], onClick: handlers[move] })),
      ...(moves.length > 0 && (editable || removable || deletable) ? [{ divider: true as const, key: 'divider' }] : []),
      ...(editable ? [{ key: 'edit', label: 'Edit', onClick: onEdit }] : []),
      ...(removable ? [{ key: 'remove-from-flow', label: 'Remove from flow', onClick: onRemoveFromFlow }] : []),
      ...(deletable ? [{ key: 'delete', label: 'Delete', tone: 'critical' as const, icon: false as const, onClick: onDelete }] : []),
    ];
    /* A Project Manager left with nothing gets no ⋮, as a user who didn't raise the AV. */
    if (items.length === 0) return null;

    return (
      <Menu
        ref={ref}
        /* Hugs the button, even in a flex row that would stretch it: the list hangs off its bottom edge. */
        className={cn('self-start', className)}
        items={items}
        align="right"
        trigger={
          trigger === 'row' ? (
            <IconButton icon="dots-three" variant="neutral-tertiary" label={label} />
          ) : (
            <IconButton
              icon="dots-three-outline-vertical-fill"
              variant="neutral"
              shape="square"
              size="sm"
              label={label}
              /* 36, the same as the small `Button`s of the status buttons it sits beside (Figma draws it 32 beside 37-high buttons); a touch screen gets 40. */
              className="size-9 pointer-coarse:size-10"
            />
          )
        }
      />
    );
  },
);
DetailCardMenu.displayName = 'DetailCardMenu';
