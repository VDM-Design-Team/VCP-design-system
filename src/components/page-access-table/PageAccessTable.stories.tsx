import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { PageAccessTable, type PageAccessGroup, type PageAccessValues } from './PageAccessTable';

/* The groups and pages Figma draws on the Page access tab. */
const GROUPS: PageAccessGroup[] = [
  {
    id: 'added-values',
    title: 'Added Values',
    pages: [
      { id: 'manage-avs', title: 'Manage AVs' },
      { id: 'task-log-trail', title: 'Task Log Trail' },
      { id: 'export-avs', title: 'Export AVs' },
    ],
  },
  { id: 'admin', title: 'Admin', pages: [{ id: 'admin-panel', title: 'Admin Panel', adminsOnly: true }] },
  {
    id: 'cycles',
    title: 'Cycles',
    pages: [
      { id: 'planning-list', title: 'Planning List' },
      { id: 'gantt-chart', title: 'Gantt Chart' },
      { id: 'cycle-settings', title: 'Cycle Settings' },
    ],
  },
  { id: 'dashboard', title: 'Dashboard', pages: [{ id: 'export-cycle-report', title: 'Export cycle report' }] },
  { id: 'flows', title: 'Handoff Flows', pages: [{ id: 'flows-page', title: 'Handoff Flows page', adminsOnly: true }] },
];

const VALUES: PageAccessValues = {
  'manage-avs': { admin: true, user: false },
  'task-log-trail': { admin: true, user: true },
  'export-avs': { admin: true, user: true },
  'admin-panel': { admin: true, user: false },
  'planning-list': { admin: true, user: false },
  'gantt-chart': { admin: true, user: false },
  'cycle-settings': { admin: true, user: false },
  'export-cycle-report': { admin: true, user: true },
  'flows-page': { admin: true, user: false },
};

const CYCLES_OFF = GROUPS.map((g) =>
  g.id === 'cycles'
    ? { ...g, disabled: true, note: 'Cycles is off for Product. Turn it on in Modules to choose who opens these pages.' }
    : g,
);

const meta = {
  title: 'Components/Forms/PageAccessTable',
  component: PageAccessTable,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Who opens which page in a domain: a row per page, grouped by area, with a switch for Admin and one for User. Admins-only pages show a lock instead ' +
          'of the User switch; a group whose area is off locks, with a line saying why. Built to the Page access tab of the domain page (Figma, 3 Dec 2026).',
      },
    },
  },
  args: { groups: GROUPS, values: VALUES, onChange: fn() },
  decorators: [
    (Story) => (
      <div className="w-200 max-w-full bg-surface-elevated p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof PageAccessTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Live: flip a switch and it follows. Each switch is named by its page and its column. */
export const Default: Story = {
  render: function Render(args) {
    const [values, setValues] = React.useState(args.values);
    return (
      <PageAccessTable
        {...args}
        values={values}
        onChange={(id, role, open) => setValues((v) => ({ ...v, [id]: { ...v[id], [role]: open } }))}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('table', { name: 'Page access' })).toBeVisible();
    await expect(c.getByRole('columnheader', { name: 'Admin' })).toBeVisible();
    const manageUser = c.getByRole('switch', { name: 'Manage AVs User' });
    await expect(manageUser).not.toBeChecked();
    await userEvent.click(manageUser);
    await expect(manageUser).toBeChecked();
    await expect(c.getByRole('switch', { name: 'Manage AVs Admin' })).toBeChecked();
  },
};

/** Reports a flip without changing anything itself: it is controlled. */
export const Controlled: Story = {
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: 'Gantt Chart User' }));
    await expect(args.onChange).toHaveBeenCalledWith('gantt-chart', 'user', true);
    await userEvent.click(c.getByRole('switch', { name: 'Export AVs Admin' }));
    await expect(args.onChange).toHaveBeenCalledWith('export-avs', 'admin', false);
    await expect(c.getByRole('switch', { name: 'Gantt Chart User' })).not.toBeChecked();
  },
};

/** The Admin Panel and the Handoff Flows page are Admins only: a lock and the words in the User column, and no User switch. */
export const AdminsOnly: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getAllByText('Admins only')).toHaveLength(2);
    await expect(c.getByRole('switch', { name: 'Admin Panel Admin' })).toBeEnabled();
    await expect(c.queryByRole('switch', { name: 'Admin Panel User' })).not.toBeInTheDocument();
    await expect(c.queryByRole('switch', { name: 'Handoff Flows page User' })).not.toBeInTheDocument();
  },
};

/** A group whose area is off: its switches lock, its title and pages grey, and a readable line says where to turn it on. */
export const GroupOff: Story = {
  args: { groups: CYCLES_OFF },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('Cycles is off for Product. Turn it on in Modules to choose who opens these pages.')).toBeVisible();
    for (const page of ['Planning List', 'Gantt Chart', 'Cycle Settings'])
      for (const role of ['Admin', 'User']) await expect(c.getByRole('switch', { name: `${page} ${role}` })).toBeDisabled();
    await expect(c.getByRole('switch', { name: 'Manage AVs Admin' })).toBeEnabled();
  },
};

/** While a save is in flight every switch is locked. */
export const Saving: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    for (const toggle of within(canvasElement).getAllByRole('switch')) await expect(toggle).toBeDisabled();
  },
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = { globals: { theme: 'dark' }, args: { groups: CYCLES_OFF } };
