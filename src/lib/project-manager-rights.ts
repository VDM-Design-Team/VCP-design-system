/**
 * What a Project Manager can do on the Added Values of the projects they manage: the ten rights a Super Admin sets on the
 * Permissions page, in its five groups, with the words Figma's screen 05 gives them (VCP v2, Figma section "Project Manager",
 * 2394:2471, called final 9 Dec 2026). One owned list: the Permissions page shows it, and what a Project Manager is offered (their
 * bulk bar, their AV page) follows the same ids.
 *
 * Admins always have every one of them. A Project Manager has them only on their projects' AVs, in the domains they can open; on
 * every other AV they are a User.
 */

/** One right's id. */
export type ProjectManagerRight =
  | 'accept-pending'
  | 'move-backlog-pending'
  | 'edit-any'
  | 'assign'
  | 'move-stages'
  | 'move-to-cycle'
  | 'accept-handoff'
  | 'choose-flow'
  | 'remove-from-flow'
  | 'delete';

export interface ProjectManagerRightGroup {
  id: string;
  /** "Incoming AVs". */
  title: string;
  rights: readonly { id: ProjectManagerRight; title: string }[];
}

/** The ten rights, in the Permissions page's order. */
export const PROJECT_MANAGER_RIGHTS: readonly ProjectManagerRightGroup[] = [
  {
    id: 'incoming',
    title: 'Incoming AVs',
    rights: [
      { id: 'accept-pending', title: 'Accept or reject pending AVs' },
      {
        id: 'move-backlog-pending',
        title: 'Move to Backlog or Pending, reopen rejected AVs',
      },
    ],
  },
  {
    id: 'work',
    title: 'While the work runs',
    rights: [
      {
        id: 'edit-any',
        title: 'Edit any of the project’s AVs, not only their own',
      },
      { id: 'assign', title: 'Assign and remove people' },
      {
        id: 'move-stages',
        title: 'Move stages without being assigned, or skip one',
      },
    ],
  },
  {
    id: 'cycles',
    title: 'Cycles',
    rights: [{ id: 'move-to-cycle', title: 'Move AVs into a cycle' }],
  },
  {
    id: 'handoffs',
    title: 'Handoffs and flows',
    rights: [
      { id: 'accept-handoff', title: 'Accept or reject a handoff' },
      { id: 'choose-flow', title: 'Choose or change an AV’s Handoff Flow' },
      { id: 'remove-from-flow', title: 'Remove an AV from its flow' },
    ],
  },
  {
    id: 'removing',
    title: 'Removing',
    rights: [{ id: 'delete', title: 'Delete AVs' }],
  },
];

/** Each right on or off, by id. */
export type ProjectManagerRights = Readonly<Record<ProjectManagerRight, boolean>>;

/** Until a Super Admin changes them (decided 9 Dec 2026): everything an Admin can do on an AV, except Delete AVs. */
export const PROJECT_MANAGER_DEFAULT_RIGHTS: ProjectManagerRights = {
  'accept-pending': true,
  'move-backlog-pending': true,
  'edit-any': true,
  assign: true,
  'move-stages': true,
  'move-to-cycle': true,
  'accept-handoff': true,
  'choose-flow': true,
  'remove-from-flow': true,
  delete: false,
};

/**
 * Which right each choice on a Project Manager's bulk bar needs, by the bar's own keys (`BulkActionBar`'s actions, and the items of
 * its Status menu). The Manage page reads it: a choice whose right is off isn't on the bar, and a menu left with no choices goes
 * (Figma's Project Manager section, 11: "only what the Permissions page allows"; each choice's right decided 9 Dec 2026, in the review of
 * DS #576, and written into Figma's Note · 11).
 */
export const PROJECT_MANAGER_BULK_RIGHTS: {
  /** The bar's menus, and `delete` for its Delete button. Status has no right of its own: it is there while one of its choices is. */
  readonly actions: Readonly<Record<string, ProjectManagerRight>>;
  /** The Status choices that need a right of their own. A submenu's key covers its Accept and Reject. */
  readonly statuses: Readonly<Record<string, ProjectManagerRight>>;
  /** Every other Status choice: moving the AVs to that stage. */
  readonly otherStatuses: ProjectManagerRight;
} = {
  actions: { urgency: 'edit-any', type: 'edit-any', cycle: 'move-to-cycle', delete: 'delete' },
  statuses: { 'pending-review': 'accept-pending', review: 'accept-handoff', backlog: 'move-backlog-pending' },
  otherStatuses: 'move-stages',
};
