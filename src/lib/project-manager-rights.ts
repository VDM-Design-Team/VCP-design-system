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

/**
 * Which right each of the Admin AV page's controls needs, for a Project Manager on an AV of a project they manage (decided 9 Dec
 * 2026, option A; written into Figma's Note · 12 beside screen 11). The AV page is the Admin's, with only what their rights allow;
 * what they can do as its initiator or assignee stays theirs whatever the rights. Every other AV opens as for a User.
 *
 * `StatusProgression` and `DetailCardMenu` read it themselves when given `projectManager`. The page's other controls are the app's,
 * so the app reads `page` for them.
 */
/**
 * What the edit page's Assignee says to a Project Manager without *Assign and remove people*, on an AV they didn't raise: `DetailCard`'s
 * `lockAssignees` takes it, so the + is dimmed with it and the chips can't be changed (decided 9 Dec 2026 in the review of
 * VCP-prototype#108, Figma Note · 12).
 */
export const PROJECT_MANAGER_ASSIGNEES_LOCKED = "Project Managers can't add or remove assignees here. Ask an Admin.";

export const PROJECT_MANAGER_AV_RIGHTS: {
  /**
   * `StatusProgression`'s buttons, by the status they are on: a spine status, or `step` for every step of the domain's chain
   * (back, on, and Move to Handoff).
   */
  readonly progression: Readonly<Record<'Draft' | 'Pending' | 'Backlog' | 'Accepted' | 'In Progress' | 'Review' | 'Completed' | 'step', ProjectManagerRight>>;
  /** `DetailCardMenu`'s items, by their keys. */
  readonly menu: Readonly<Record<'backlog' | 'pending' | 'draft' | 'edit' | 'remove-from-flow' | 'delete', ProjectManagerRight>>;
  /** The page's other controls, which the app draws and checks. */
  readonly page: Readonly<Record<'parts' | 'assignees' | 'cycle' | 'flow', ProjectManagerRight>>;
} = {
  progression: {
    /* Save as Draft and Submit on someone else's draft: editing it. */
    Draft: 'edit-any',
    Pending: 'accept-pending',
    /* Accept or Reject straight from the Backlog decides an incoming AV, as on Pending (decided 9 Dec 2026 in the review of #579):
       under the move right instead, parking a Pending AV and accepting it from the Backlog would get round this one. */
    Backlog: 'accept-pending',
    Accepted: 'move-stages',
    'In Progress': 'move-stages',
    Review: 'accept-handoff',
    /* Development's Deploy, after the handoff: the last move through the stages. */
    Completed: 'move-stages',
    step: 'move-stages',
  },
  menu: {
    backlog: 'move-backlog-pending',
    pending: 'move-backlog-pending',
    draft: 'move-backlog-pending',
    edit: 'edit-any',
    'remove-from-flow': 'remove-from-flow',
    delete: 'delete',
  },
  page: {
    /* Add Part, and renaming a part (`MultipartSection`'s handlers). */
    parts: 'edit-any',
    /* Adding and removing assignees. */
    assignees: 'assign',
    /* The Cycle field. */
    cycle: 'move-to-cycle',
    /* The Handoff Flow choice when accepting (`AcceptPendingAVModal`'s `flow`), and changing it. Without it, a bulk Accept's line doesn't offer
       a way to change one either (`BulkActionConfirmModal`'s `proposedFlows.canChange`, decided 10 Dec 2026). */
    flow: 'choose-flow',
  },
};
