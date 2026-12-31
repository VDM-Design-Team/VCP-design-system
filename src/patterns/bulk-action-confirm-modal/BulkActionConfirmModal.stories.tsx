import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { BulkActionConfirmModal } from './BulkActionConfirmModal';

const ITEMS = [
  { href: '#/added-values/VCP-12345', ref: 'VCP-12345', title: 'Added Value Title Here (if the title is super long, just truncate it so that the row keeps its shape in the list)' },
  { href: '#/added-values/VCP-12346', ref: 'VCP-12346', title: 'Collapsible Sidebar for Improved Table Workspace in VCP Admin Dashboard' },
];
/** Figma's reasons for rejecting a Pending Added Value. */
const REASONS = [
  { value: 'incomplete', label: 'Incomplete or Unclear Submission', explanation: 'Missing key details or not clear enough to review and proceed.' },
  { value: 'duplicate', label: 'Duplicate', explanation: 'This Added Value already exists.' },
  { value: 'out-of-scope', label: 'Out of Scope', explanation: 'This is outside what the team can take on.' },
  { value: 'needs-refinement', label: 'Needs Refinement', explanation: 'The request needs more definition before it can be accepted.' },
  { value: 'other', label: 'Other', other: true },
];
/** Figma's reasons for rejecting a handed-off Added Value. */
const HANDOFF_REASONS = [
  { value: 'functionality', label: 'Functionality', explanation: 'The delivery is complete but missing something that was requested in the Value outcome, interaction, or required deliverable.' },
  { value: 'design-mismatch', label: 'Design Mismatch', explanation: 'The delivery does not match the approved design.' },
  { value: 'execution-refinement', label: 'Execution Refinement', explanation: 'The idea is right but the execution needs polish.' },
  { value: 'request-refinement', label: 'Request Refinement', explanation: 'The original request needs to be clarified or adjusted.' },
  { value: 'misalignment', label: 'Misalignment / Not Needed', explanation: 'The delivery does not line up with what is needed, or it is no longer needed.' },
  { value: 'other', label: 'Other', other: true },
];

/* One mock per story that reads what `onConfirm` is handed. */
const backlogConfirm = fn();
const multipartConfirm = fn();
const rejectConfirm = fn();
const archiveConfirm = fn();

const meta = {
  title: 'Patterns/BulkActionConfirmModal',
  component: BulkActionConfirmModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The question after a bulk choice, one component for every action: pass the `action` and the selected Added Values, and it draws the title, the field the ' +
          'action collects (or the value it changes to), the list with a field per Added Value where the action has one, and Cancel / Confirm. It does nothing itself.',
      },
    },
  },
} satisfies Meta<typeof BulkActionConfirmModal>;

export default meta;
type Story = StoryObj;

/* `findByRole`, not `getByRole`: the dialog mounts one effect after the first render. Under `act` (the Vitest run) that has happened
   before the play function starts; in a built Storybook (what Chromatic tests) it has not, so wait for the dialog. */
const dialog = async (name: string) => within(await within(document.body).findByRole('dialog', { name }));
const open = async (d: Awaited<ReturnType<typeof dialog>>) => userEvent.click(d.getByRole('button', { name: 'List of Added Values' }));

/** Figma's `Change Urgency`: the new value as its own tag, the list collapsed, Cancel and Confirm. Type, Cycle and Status are the same with their own tag. */
export const Urgency: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="urgency" value="Low" items={ITEMS} />,
  play: async () => {
    const d = await dialog('Change Urgency for 2 Added Values');
    await expect(d.getByText('Selected AVs will be updated to:')).toBeVisible();
    await expect(d.getByRole('button', { name: 'List of Added Values' })).toHaveAttribute('aria-expanded', 'false');
    await open(d);
    await expect(d.getByText('VCP-12345')).toBeVisible();
    await userEvent.click(d.getByRole('button', { name: 'List of Added Values' }));
    await expect(d.queryByText('VCP-12345')).toBeNull();
  },
};

/** Figma's `Type=Move to Archive`: no field, one line saying where they go, the plain list, and **Move to Archive** in place of Confirm. */
export const Archive: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={archiveConfirm} action="archive" items={ITEMS} defaultExpanded />,
  play: async () => {
    const d = await dialog('Move 2 Added Values to Archive');
    await expect(d.getByText('Each goes to Archive Completed, Archive Rejected or Archive Backlogs, by its status.')).toBeVisible();
    await expect(d.queryByRole('textbox')).toBeNull();
    await expect(d.queryByRole('button', { name: 'Confirm' })).toBeNull();
    await userEvent.click(d.getByRole('button', { name: 'Move to Archive' }));
    await expect(archiveConfirm).toHaveBeenCalled();
  },
};

export const TypeCycleAndStatus: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <>
      <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="type" value="Type 2" items={ITEMS} />
    </>
  ),
  play: async () => {
    await expect((await dialog('Change Type for 2 Added Values')).getByText('Type 2')).toBeVisible();
  },
};

export const Cycle: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="cycle" value={{ code: 'C18', start: '2025-09-20', end: '2026-10-02' }} items={ITEMS} />,
  play: async () => {
    await expect((await dialog('Change Cycle for 2 Added Values')).getByText(/C18/)).toBeVisible();
  },
};

/** Any other status (In Progress, For QA…): Figma draws no popup for these, so this is the plain "Change Status". */
export const Status: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="status" value="In Progress" items={ITEMS} />,
  play: async () => {
    await expect((await dialog('Change Status for 2 Added Values')).getByText('In Progress')).toBeVisible();
  },
};

/**
 * Backlog: a Feedback field for all, required, and in the list each Added Value can take its own reason instead. A Confirm while any Added Value has neither says so and goes nowhere.
 * `onConfirm` gets `{ value, overrides }`.
 */
export const Backlog: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={backlogConfirm} action="backlog" items={ITEMS} defaultExpanded />,
  play: async () => {
    backlogConfirm.mockClear();
    const d = await dialog('Move 2 Added Values to Backlog');
    await expect(d.getByText('This will be applied to all selected Added Values unless overridden below.')).toBeVisible();
    /* One Added Value with its own reason is not enough: the other has none. */
    await userEvent.type(d.getByRole('textbox', { name: 'Reason for VCP-12346' }), 'Waiting on design');
    await userEvent.click(d.getByRole('button', { name: 'Confirm' }));
    await expect(await d.findByText('Enter feedback, or some for each Added Value.')).toBeVisible();
    await expect(backlogConfirm).not.toHaveBeenCalled();
    await waitFor(() => expect(d.getByRole('textbox', { name: 'Feedback' })).toHaveFocus());
    await userEvent.clear(d.getByRole('textbox', { name: 'Reason for VCP-12346' }));
    await userEvent.type(d.getByRole('textbox', { name: 'Feedback' }), 'Not this quarter');
    await userEvent.type(d.getByRole('textbox', { name: 'Reason for VCP-12346' }), 'Waiting on design');
    await expect(d.getByRole('textbox', { name: 'Reason for VCP-12345' })).toHaveAttribute('placeholder', 'Uses bulk reason unless overridden');
    await userEvent.click(d.getByRole('button', { name: 'Confirm' }));
    await waitFor(() =>
      expect(backlogConfirm).toHaveBeenCalledWith({ value: 'Not this quarter', overrides: { 'VCP-12346': 'Waiting on design' } }),
    );
  },
};

/** Accept Pending, development: **Multipart Value** for all, and per Added Value (which follows the bulk one until it is changed). */
export const AcceptPendingDevelopment: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={multipartConfirm} action="accept-pending" domain="development" items={ITEMS} defaultExpanded />,
  play: async () => {
    const d = await dialog('Accept 2 Pending Added Values');
    await expect(d.getByText(/Split this value into parts/)).toBeVisible();
    /* Ticking the bulk one ticks every Added Value that was not touched; untick one and it overrides. */
    await userEvent.click(d.getByRole('checkbox', { name: /^Multipart Value$|Split this value/ }));
    await expect(d.getByRole('checkbox', { name: 'Multipart Value for VCP-12345' })).toBeChecked();
    await expect(d.getByRole('checkbox', { name: 'Multipart Value for VCP-12346' })).toBeChecked();
    await userEvent.click(d.getByRole('checkbox', { name: 'Multipart Value for VCP-12346' }));
    await userEvent.click(d.getByRole('button', { name: 'Confirm' }));
    await waitFor(() =>
      expect(multipartConfirm).toHaveBeenCalledWith({ value: true, overrides: { 'VCP-12346': false } }),
    );
  },
};

/** Accept Pending outside development: nothing to collect, just the list. `onConfirm` gets `null`. */
export const AcceptPendingOther: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="accept-pending" domain="other" items={ITEMS} />,
  play: async () => {
    const d = await dialog('Accept 2 Pending Added Values');
    await expect(d.queryByRole('checkbox')).toBeNull();
  },
};

/** Figma 08's three Pending Added Values: two have a flow their initiator chose. */
const FLOW_ITEMS = [
  { href: '#/added-values/VCP-1201', ref: 'VCP-1201', title: 'Supplier scorecard on the planning page' },
  { href: '#/added-values/VCP-1204', ref: 'VCP-1204', title: 'Holiday registry export' },
  { href: '#/added-values/VCP-1205', ref: 'VCP-1205', title: 'Filters for the notification inbox' },
];

/**
 * Accept Pending, some with a proposed flow (decided 7 Dec 2026, Figma VCP Pages - Flows, 08): each goes onto the flow its initiator chose, and one line under the field says so. To change a
 * flow, or keep one in the domain, that Added Value is accepted on its own.
 */
export const AcceptPendingWithFlows: Story = {
  render: () => (
    <BulkActionConfirmModal
      open
      onClose={fn()}
      onConfirm={fn()}
      action="accept-pending"
      domain="development"
      proposedFlows={{ count: 2, domain: 'Development' }}
      items={FLOW_ITEMS}
      defaultExpanded
    />
  ),
  play: async () => {
    const d = await dialog('Accept 3 Pending Added Values');
    await expect(
      d.getByText('2 go onto the flow their initiator chose. To change a flow, or keep one in Development, accept that Added Value on its own.'),
    ).toBeVisible();
  },
};

/**
 * A Project Manager without *Choose or change an AV's Handoff Flow* (`canChange: false`, decided 10 Dec 2026, Figma's Project Manager section, Note · 11): the line says where they go,
 * and nothing about changing a flow, as accepting one alone asks them nothing either.
 */
export const AcceptPendingWithFlowsForAProjectManager: Story = {
  render: () => (
    <BulkActionConfirmModal
      open
      onClose={fn()}
      onConfirm={fn()}
      action="accept-pending"
      domain="development"
      proposedFlows={{ count: 2, domain: 'Development', canChange: false }}
      items={FLOW_ITEMS}
      defaultExpanded
    />
  ),
  play: async () => {
    const d = await dialog('Accept 3 Pending Added Values');
    await expect(d.getByText('2 go onto the flow their initiator chose.', { exact: true })).toBeVisible();
    await expect(d.queryByText(/accept that Added Value on its own/)).toBeNull();
  },
};

/** One with a flow, in Product (no field there): the line alone, in the singular. */
export const AcceptPendingOneFlow: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="accept-pending" domain="design" proposedFlows={{ count: 1, domain: 'Product' }} items={ITEMS} />
  ),
  play: async () => {
    const d = await dialog('Accept 2 Pending Added Values');
    await expect(d.getByText('1 goes onto the flow its initiator chose. To change the flow, or keep it in Product, accept that Added Value on its own.')).toBeVisible();
    await expect(d.queryByRole('checkbox')).toBeNull();
  },
};

/** Accept: development asks **Require Cypress Test Script**, Product (`design`) asks **Copy to Dev**, anything else asks nothing. */
export const AcceptDevelopmentAndProduct: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="accept" domain="development" items={ITEMS} />,
  play: async () => {
    await expect((await dialog('Accept 2 Added Values')).getByRole('checkbox', { name: 'Require Cypress Test Script' })).toBeVisible();
  },
};

export const AcceptProduct: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="accept" domain="design" items={ITEMS} />,
  play: async () => {
    await expect((await dialog('Accept 2 Added Values')).getByRole('checkbox', { name: 'Copy to Dev' })).toBeVisible();
  },
};

/** Reject Pending: a **Rejection Reason** from the page's list, required; a Confirm without one says so and goes nowhere. */
export const RejectPending: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={rejectConfirm} action="reject-pending" reasons={REASONS} items={ITEMS} defaultExpanded />,
  play: async () => {
    const d = await dialog('Reject 2 Pending Added Values');
    await userEvent.click(d.getByRole('button', { name: 'Confirm' }));
    await expect(await d.findByText('Select a rejection reason, or one for each Added Value.')).toBeVisible();
    await expect(rejectConfirm).not.toHaveBeenCalled();
    /* One for all (its explanation shows), and Other for the second (a note field shows instead). */
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Rejection Reason' }), 'Duplicate');
    await expect(await d.findByText('This Added Value already exists.')).toBeVisible();
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Rejection reason for VCP-12346' }), 'Other');
    await userEvent.type(d.getByRole('textbox', { name: 'Other rejection reason for VCP-12346' }), 'Not ours');
    await userEvent.click(d.getByRole('button', { name: 'Confirm' }));
    await waitFor(() =>
      expect(rejectConfirm).toHaveBeenCalledWith({
        value: 'duplicate',
        overrides: { 'VCP-12346': 'other' },
        detail: undefined,
        overrideDetails: { 'VCP-12346': 'Not ours' },
      }),
    );
  },
};

/** Reject: the same, with a red Confirm and a grey Cancel — the destructive one. Both rejects (this and Reject Pending) are red. */
export const Reject: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="reject" reasons={HANDOFF_REASONS} items={ITEMS} />,
  play: async () => {
    const d = await dialog('Reject 2 Added Values');
    const confirm = d.getByRole('button', { name: 'Confirm' });
    await expect(getComputedStyle(confirm).backgroundColor).not.toBe(getComputedStyle(d.getByRole('button', { name: 'Cancel' })).backgroundColor);
    await expect(confirm.className).toContain('critical');
    /* Grey (neutral outline) beside the red answer, not the blue outline. */
    await expect(d.getByRole('button', { name: 'Cancel' }).className).toContain('neutral-outline');
  },
};

/** Reject Pending is red too, with the same grey Cancel. */
export const RejectPendingIsRed: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="reject-pending" reasons={REASONS} items={ITEMS} />,
  play: async () => {
    const d = await dialog('Reject 2 Pending Added Values');
    await expect(d.getByRole('button', { name: 'Confirm' }).className).toContain('critical');
    await expect(d.getByRole('button', { name: 'Cancel' }).className).toContain('neutral-outline');
  },
};

/** The status an action changes to is a `StatusTag`: a spine status keeps its colour, a domain step the shared one. */
export const StatusIsAStatusTag: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="status" value="In Progress" items={ITEMS} />,
  play: async () => {
    const d = await dialog('Change Status for 2 Added Values');
    const tag = d.getByText('In Progress');
    /* In Progress is the info tone, not the neutral grey a plain `Tag` would be. */
    await expect(tag.className + (tag.parentElement?.className ?? '')).toContain('info');
  },
};

/** A single Added Value reads singular. */
export const One: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="urgency" value="High" items={ITEMS.slice(0, 1)} />,
  play: async () => {
    await expect((await dialog('Change Urgency for 1 Added Value')).getByText('High')).toBeVisible();
  },
};

/** Confirm is in flight: it spins, Cancel locks and nothing closes the dialog until it is done. */
export const Confirming: Story = {
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="urgency" value="Low" items={ITEMS} loading />,
  play: async () => {
    await expect((await dialog('Change Urgency for 2 Added Values')).getByRole('button', { name: 'Cancel' })).toBeDisabled();
  },
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = {
  globals: { theme: 'dark' },
  render: () => <BulkActionConfirmModal open onClose={fn()} onConfirm={fn()} action="reject" reasons={HANDOFF_REASONS} items={ITEMS} defaultExpanded />,
};
