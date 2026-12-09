import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import {
  DomainSettingsPage,
  type AnnouncementDomain,
  type DomainModule,
  type DomainPageAccessGroup,
  type DomainSettings,
  type DomainSettingsDomain,
  type DomainSettingsPageProps,
} from './DomainSettingsPage';
import { ToastProvider, ToastViewport, changesNotSaved, changesSaved, useToast } from '../../components/toast';

const own = (name: string) => (/s$/i.test(name) ? `${name}’` : `${name}’s`);

/* The modules Figma draws for Product, with each line in the domain's own words. The set is the app's: Test Script Queue
   only on Quality Assurance, and no Kanban module anywhere. Development's Kanban Board is a Cycles page, so its Cycles line
   names the board: "Cycles, the Planning List, the Kanban Board, the Gantt Chart and Cycle Settings." (Figma 04b). */
const modulesFor = (name: string): DomainModule[] => [
  {
    id: 'cycles',
    title: 'Cycles',
    description:
      name === 'Development'
        ? 'Cycles, the Planning List, the Kanban Board, the Gantt Chart and Cycle Settings.'
        : 'Cycles, the Planning List, the Gantt Chart and Cycle Settings.',
  },
  { id: 'dashboard', title: 'Dashboard', description: 'Capacity, cycle metrics and burndown charts.' },
  { id: 'holiday-registry', title: 'Holiday Registry', description: 'A holiday calendar that capacity planning counts.' },
  { id: 'multipart', title: 'Multipart', description: 'Split an accepted AV into parts, one per value set.' },
  { id: 'flows', title: 'Handoff Flows', description: 'Send AVs through other domains in turn, on routes this domain’s Admins set.' },
  { id: 'send-to-qa', title: 'Send completed AVs to QA', description: `Adds ${own(name)} completed AVs to the Test Script Queue in Quality Assurance.` },
  { id: 'announcements', title: 'Announcements', description: `${own(name)} Admins post announcements to ${name}.` },
];

/* The groups and pages Figma draws on the Page access tab; each area's pages lock while its module is off. */
const GROUPS: DomainPageAccessGroup[] = [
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
    module: 'cycles',
    pages: [
      { id: 'planning-list', title: 'Planning List' },
      { id: 'gantt-chart', title: 'Gantt Chart' },
      { id: 'cycle-settings', title: 'Cycle Settings' },
    ],
  },
  { id: 'dashboard', title: 'Dashboard', module: 'dashboard', pages: [{ id: 'export-cycle-report', title: 'Export cycle report' }] },
  { id: 'flows', title: 'Handoff Flows', module: 'flows', pages: [{ id: 'flows-page', title: 'Handoff Flows page', adminsOnly: true }] },
];

const OTHER_DOMAINS: AnnouncementDomain[] = [
  { id: 'development', name: 'Development' },
  { id: 'qa', name: 'Quality Assurance' },
  { id: 'besa-content', name: 'BESA Content' },
  { id: 'besa-partner', name: 'BESA Partner' },
  { id: 'funnels', name: 'Besa Digital Funnels', status: 'inactive' },
];

const SAVED: DomainSettings = {
  modules: {
    cycles: false,
    dashboard: true,
    'holiday-registry': false,
    multipart: false,
    flows: true,
    'send-to-qa': false,
    announcements: true,
  },
  pageAccess: {
    'manage-avs': { admin: true, user: false },
    'task-log-trail': { admin: true, user: true },
    'export-avs': { admin: true, user: true },
    'admin-panel': { admin: true, user: false },
    'planning-list': { admin: true, user: false },
    'gantt-chart': { admin: true, user: false },
    'cycle-settings': { admin: true, user: false },
    'export-cycle-report': { admin: true, user: true },
    'flows-page': { admin: true, user: false },
  },
  cycleLength: 14,
  announcements: { toOtherDomains: false, allDomains: false, domains: [] },
};

const CYCLES_ON: DomainSettings = { ...SAVED, modules: { ...SAVED.modules, cycles: true } };

const PRODUCT: DomainSettingsDomain = { name: 'Product', address: 'product.valuechainplus.com', status: 'active' };

/* Development's Page access (Kanban K15, K16): the Kanban Board row sits in Cycles, right after Planning List, as in V2.
   Only Development has it. Both switches start On where nothing was saved yet; a saved choice is always kept. */
const DEVELOPMENT: DomainSettingsDomain = { name: 'Development', address: 'development.valuechainplus.com', status: 'active' };
const DEV_GROUPS: DomainPageAccessGroup[] = GROUPS.map((g) =>
  g.id === 'cycles'
    ? { ...g, pages: [g.pages[0], { id: 'kanban-board', title: 'Kanban Board' }, ...g.pages.slice(1)] }
    : g,
);
const DEV_SAVED: DomainSettings = {
  ...CYCLES_ON,
  pageAccess: { ...SAVED.pageAccess, 'kanban-board': { admin: true, user: true } },
};
const DEV_CYCLES_OFF: DomainSettings = { ...DEV_SAVED, modules: { ...DEV_SAVED.modules, cycles: false } };
const DEV_ARGS = {
  domain: DEVELOPMENT,
  modules: modulesFor('Development'),
  pageAccessGroups: DEV_GROUPS,
  otherDomains: [{ id: 'product', name: 'Product' }, ...OTHER_DOMAINS.filter((d) => d.id !== 'development')],
  defaultTab: 'page-access' as const,
};
const CYCLES_PAGES = ['Planning List', 'Kanban Board', 'Gantt Chart', 'Cycle Settings'];
/* The page names in the table, in order. */
const pageNames = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll('th[scope="row"]')].map((th) => th.textContent?.trim());
const FUNNELS: DomainSettingsDomain = {
  name: 'Besa Digital Funnels',
  address: 'besa-digital-funnels.valuechainplus.com',
  status: 'inactive',
};

const NOTE = 'Off when you save. Nothing in it is deleted.';
const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const meta = {
  title: 'Patterns/DomainSettingsPage',
  component: DomainSettingsPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The Super Admin’s page for one domain: back to the Domains list, its status and address with Deactivate domain (or Activate domain), and three ' +
          'tabs, Modules, Page access and Settings, under one save bar. Nothing changes until Save Changes; turning Handoff Flows off asks first, leaving with ' +
          'changes asks the leave question, and deactivating asks in red and applies at once. The data, the save and the toasts are the app’s. Built to ' +
          'the domain page in Figma (3 Dec 2026). It goes in `AppShell`’s `page` slot.',
      },
    },
  },
  args: {
    domain: PRODUCT,
    modules: modulesFor('Product'),
    pageAccessGroups: GROUPS,
    otherDomains: OTHER_DOMAINS.filter((d) => d.name !== 'Product'),
    settings: SAVED,
    ownFlows: 3,
    passingFlows: 2,
    waitingAVs: 2,
    onSave: fn(),
    onLeave: fn(),
    onDeactivate: fn(),
    onActivate: fn(),
    onDirtyChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-surface-canvas">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DomainSettingsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/* The app around the page, as it would be written: it owns the saved settings, the status, the save, the toasts and the route. */
function App({ failSave, failDeactivate, ...args }: DomainSettingsPageProps & { failSave?: boolean; failDeactivate?: boolean }) {
  const { toast } = useToast();
  const [saved, setSaved] = React.useState(args.settings);
  const [status, setStatus] = React.useState(args.domain.status);
  const [left, setLeft] = React.useState(false);

  if (left) return <h1 className="px-8 pt-8 text-body-lg-semibold text-text-secondary">Domains</h1>;
  return (
    <DomainSettingsPage
      {...args}
      domain={{ ...args.domain, status }}
      settings={saved}
      onSave={async (next) => {
        args.onSave(next);
        await wait(200);
        if (failSave) {
          /* The edits stay (the saved settings do not change), and the toast says so. */
          toast(changesNotSaved());
          throw new Error('Not saved');
        }
        setSaved(next);
        toast(changesSaved());
      }}
      onDeactivate={async () => {
        args.onDeactivate();
        await wait(200);
        /* A real app says so in a toast; the question stays open to try again. */
        if (failDeactivate) throw new Error('Not deactivated');
        setStatus('inactive');
      }}
      onActivate={async () => {
        args.onActivate();
        await wait(200);
        setStatus('active');
      }}
      onLeave={() => {
        args.onLeave();
        setLeft(true);
      }}
    />
  );
}

const app = (extra: { failSave?: boolean; failDeactivate?: boolean } = {}): Story['render'] =>
  function Render(args) {
    return (
      <ToastProvider position="top-right">
        <App {...args} {...extra} />
        <ToastViewport />
      </ToastProvider>
    );
  };

const body = () => within(document.body);

/** Would the browser ask before leaving? It does when the page has called `preventDefault` on `beforeunload`. */
const asksBeforeLeaving = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

/** The page, on its Modules tab (Figma s04): the status strip, an intro line, one row per module, and nothing to save. */
export const Modules: Story = {
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Product' })).toBeVisible();
    await expect(c.getByRole('button', { name: 'Back to Domains' })).toBeVisible();
    await expect(c.getByText('Active')).toBeVisible();
    await expect(c.getByText('product.valuechainplus.com')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Deactivate domain' }).className).toContain('border-accent-critical-outline-border-default');
    await expect(c.getByRole('tab', { name: 'Modules' })).toHaveAttribute('aria-selected', 'true');
    await expect(
      c.getByText('Turn whole areas on or off for Product. Turning one off hides it; nothing in it is deleted, and it comes back as it was.'),
    ).toBeVisible();
    await expect(c.getAllByRole('switch')).toHaveLength(7);
    await expect(c.getByRole('switch', { name: 'Cycles' })).not.toBeChecked();
    await expect(c.getByRole('switch', { name: 'Handoff Flows' })).toBeChecked();
    await expect(c.getByRole('switch', { name: 'Handoff Flows' })).toHaveAccessibleDescription(
      'Send AVs through other domains in turn, on routes this domain’s Admins set.',
    );
    await expect(c.getByText('No unsaved changes')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Save Changes' })).toHaveAttribute('aria-disabled', 'true');
    await expect(c.getByRole('button', { name: 'Cancel' })).toBeEnabled();
    await expect(asksBeforeLeaving()).toBe(false);
  },
};

/** Handoff Flows switched off, not saved yet (s05): the note says what Save will do, the bar counts it, and the edit survives a change of tab. */
export const FlowsOffUnsaved: Story = {
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: 'Handoff Flows' }));
    await expect(c.getByRole('switch', { name: 'Handoff Flows' })).not.toBeChecked();
    await expect(c.getByText(NOTE)).toBeVisible();
    await expect(c.getByText('1 unsaved change')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Save Changes' })).not.toHaveAttribute('aria-disabled');
    await waitFor(() => expect(asksBeforeLeaving()).toBe(true));

    /* Page access: the Handoff Flows page locks while Handoff Flows is off. Then back: the edit is still there. */
    await userEvent.click(c.getByRole('tab', { name: 'Page access' }));
    await expect(c.getByRole('switch', { name: 'Handoff Flows page Admin' })).toBeDisabled();
    await expect(c.getByText('Handoff Flows is off for Product. Turn it on in Modules to choose who opens these pages.')).toBeVisible();
    await userEvent.click(c.getByRole('tab', { name: 'Modules' }));
    await expect(c.getByRole('switch', { name: 'Handoff Flows' })).not.toBeChecked();
    await expect(c.getByText('1 unsaved change')).toBeVisible();

    /* Switched back on: nothing to save, and no note. */
    await userEvent.click(c.getByRole('switch', { name: 'Handoff Flows' }));
    await expect(c.queryByText(NOTE)).not.toBeInTheDocument();
    await expect(c.getByText('No unsaved changes')).toBeVisible();
  },
};

/**
 * Save Changes with Handoff Flows off asks first (s06), in blue: nothing is lost. The question counts the flows it touches. Its Cancel goes
 * back with the change still unsaved and focus on Save Changes; Turn off Handoff Flows saves.
 */
export const TurnOffFlowsQuestion: Story = {
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: 'Handoff Flows' }));
    const save = c.getByRole('button', { name: 'Save Changes' });
    await userEvent.click(save);

    let question = await body().findByRole('dialog', { name: 'Turn off Handoff Flows for Product?' });
    await expect(question).toHaveAccessibleDescription(
      'No new AV can start a flow that has Product on its route: Product’s 3 flows, and 2 flows of other domains that pass through it. ' +
        'AVs already on a flow finish their route. Product’s Admins lose the Handoff Flows page. Nothing is deleted: the flows work again when Handoff Flows is turned back on.',
    );
    await expect(within(question).getByRole('button', { name: 'Turn off Handoff Flows' }).className).toContain('bg-action-primary-surface-default');
    await expect(args.onSave).not.toHaveBeenCalled();

    await userEvent.click(within(question).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(body().queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(save).toHaveFocus());
    await expect(c.getByRole('switch', { name: 'Handoff Flows' })).not.toBeChecked();
    await expect(c.getByText('1 unsaved change')).toBeVisible();

    await userEvent.click(save);
    question = await body().findByRole('dialog', { name: 'Turn off Handoff Flows for Product?' });
    await userEvent.click(within(question).getByRole('button', { name: 'Turn off Handoff Flows' }));
    await expect(within(question).getByRole('button', { name: 'Turn off Handoff Flows' })).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(body().getByText('Changes saved')).toBeVisible(), { timeout: 3000 });
    await waitFor(() => expect(body().queryByRole('dialog')).not.toBeInTheDocument());
    await expect(args.onSave).toHaveBeenCalledWith(expect.objectContaining({ modules: expect.objectContaining({ flows: false }) }));
    await expect(c.getByText('No unsaved changes')).toBeVisible();
    /* Saved, so Save Changes is off, but it still holds focus. */
    await expect(save).toHaveAttribute('aria-disabled', 'true');
    await waitFor(() => expect(save).toHaveFocus());
  },
};

/**
 * Leaving with unsaved changes asks the system's leave question (s11), for Cancel and for ←. Its Cancel (or Escape) stays with the
 * changes and hands focus back to what opened it; Confirm drops them and leaves.
 */
export const LeaveQuestion: Story = {
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: 'Dashboard' }));
    const cancel = c.getByRole('button', { name: 'Cancel' });
    await userEvent.click(cancel);

    let question = await body().findByRole('alertdialog', { name: 'Are you sure you want to leave?' });
    await expect(question).toHaveAccessibleDescription('You have unsaved changes which will be lost if you leave this page.');
    await userEvent.click(within(question).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(body().queryByRole('alertdialog')).not.toBeInTheDocument());
    await waitFor(() => expect(cancel).toHaveFocus());
    await expect(c.getByText('1 unsaved change')).toBeVisible();
    await expect(args.onLeave).not.toHaveBeenCalled();

    const back = c.getByRole('button', { name: 'Back to Domains' });
    await userEvent.click(back);
    await body().findByRole('alertdialog', { name: 'Are you sure you want to leave?' });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(body().queryByRole('alertdialog')).not.toBeInTheDocument());
    await waitFor(() => expect(back).toHaveFocus());

    await userEvent.click(back);
    question = await body().findByRole('alertdialog', { name: 'Are you sure you want to leave?' });
    await userEvent.click(within(question).getByRole('button', { name: 'Confirm' }));
    await expect(args.onLeave).toHaveBeenCalledTimes(1);
    await expect(await c.findByRole('heading', { level: 1, name: 'Domains' })).toBeVisible();
  },
};

/** With no unsaved changes, Cancel (and ←) just leave: no question. */
export const LeaveWithoutChanges: Story = {
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Cancel' }));
    await expect(body().queryByRole('alertdialog')).not.toBeInTheDocument();
    await expect(args.onLeave).toHaveBeenCalledTimes(1);
    await expect(c.getByRole('heading', { level: 1, name: 'Domains' })).toBeVisible();
  },
};

/**
 * The Page access tab (s07), with Cycles off: the Cycles group is locked with a readable line saying where to turn it on, and the
 * Admin Panel and the Handoff Flows page are Admins only. Turning Cycles on in Modules unlocks the group, and both edits count.
 */
export const PageAccessCyclesOff: Story = {
  args: { defaultTab: 'page-access' },
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('tab', { name: 'Page access' })).toHaveAttribute('aria-selected', 'true');
    await expect(
      c.getByText('Admins open every page unless you turn it off here. Users open only the pages you turn on. Super Admins open every page.'),
    ).toBeVisible();
    await expect(c.getByRole('table', { name: 'Page access for Product' })).toBeVisible();
    await expect(c.getByText('Cycles is off for Product. Turn it on in Modules to choose who opens these pages.')).toBeVisible();
    for (const page of ['Planning List', 'Gantt Chart', 'Cycle Settings'])
      for (const role of ['Admin', 'User']) await expect(c.getByRole('switch', { name: `${page} ${role}` })).toBeDisabled();
    await expect(c.getAllByText('Admins only')).toHaveLength(2);
    await expect(c.queryByRole('switch', { name: 'Admin Panel User' })).not.toBeInTheDocument();
    await expect(c.getByText('Page access opens or hides a page. It doesn’t change what anyone can do on it.')).toBeVisible();

    await userEvent.click(c.getByRole('tab', { name: 'Modules' }));
    await userEvent.click(c.getByRole('switch', { name: 'Cycles' }));
    await userEvent.click(c.getByRole('tab', { name: 'Page access' }));
    await expect(c.queryByText('Cycles is off for Product. Turn it on in Modules to choose who opens these pages.')).not.toBeInTheDocument();
    await userEvent.click(c.getByRole('switch', { name: 'Planning List User' }));
    await expect(c.getByRole('switch', { name: 'Planning List User' })).toBeChecked();
    await expect(c.getByText('2 unsaved changes')).toBeVisible();
  },
};

/**
 * Development's Page access (Kanban K15): a Kanban Board row in Cycles, right after Planning List, with Admin and User both
 * On (nothing saved yet). Turning one off is an edit like any other: it counts, and nothing changes until Save Changes.
 * Turning it back on clears the edit, so the story rests as K15.
 */
export const PageAccessDevelopment: Story = {
  args: { ...DEV_ARGS, settings: DEV_SAVED },
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('table', { name: 'Page access for Development' })).toBeVisible();
    const names = pageNames(canvasElement);
    const at = names.indexOf('Planning List');
    await expect(names.slice(at, at + 4)).toEqual(CYCLES_PAGES);
    for (const role of ['Admin', 'User']) {
      const toggle = c.getByRole('switch', { name: `Kanban Board ${role}` });
      await expect(toggle).toBeEnabled();
      await expect(toggle).toBeChecked();
    }
    await userEvent.click(c.getByRole('switch', { name: 'Kanban Board User' }));
    await expect(c.getByRole('switch', { name: 'Kanban Board User' })).not.toBeChecked();
    await expect(c.getByText('1 unsaved change')).toBeVisible();
    await userEvent.click(c.getByRole('switch', { name: 'Kanban Board User' }));
    await expect(c.getByRole('switch', { name: 'Kanban Board User' })).toBeChecked();
    await expect(c.getByText('No unsaved changes')).toBeVisible();
  },
};

/**
 * Development with Cycles off (Kanban K16): the Kanban Board row keeps its saved switches but can't be changed, like the
 * rest of Cycles. Turning Cycles back on brings the saved choices back: nothing is lost.
 */
export const PageAccessDevelopmentCyclesOff: Story = {
  args: { ...DEV_ARGS, settings: DEV_CYCLES_OFF },
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('Cycles is off for Development. Turn it on in Modules to choose who opens these pages.')).toBeVisible();
    for (const page of CYCLES_PAGES)
      for (const role of ['Admin', 'User']) await expect(c.getByRole('switch', { name: `${page} ${role}` })).toBeDisabled();
    /* The board's saved choices are kept, not cleared. */
    await expect(c.getByRole('switch', { name: 'Kanban Board Admin' })).toBeChecked();
    await expect(c.getByRole('switch', { name: 'Kanban Board User' })).toBeChecked();
  },
};

/** Other domains have no Kanban Board row: Product's Cycles group is Planning List, Gantt Chart and Cycle Settings. */
export const PageAccessNoKanbanElsewhere: Story = {
  args: { defaultTab: 'page-access', settings: CYCLES_ON },
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('table', { name: 'Page access for Product' })).toBeVisible();
    await expect(c.queryByRole('switch', { name: 'Kanban Board Admin' })).not.toBeInTheDocument();
    const names = pageNames(canvasElement);
    const at = names.indexOf('Planning List');
    await expect(names.slice(at, at + 3)).toEqual(['Planning List', 'Gantt Chart', 'Cycle Settings']);
  },
};

/** The Settings tab (s08): the cycle length is locked while Cycles is off, and announcements go to Product only. */
export const Settings: Story = {
  args: { defaultTab: 'settings' },
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('How the areas you turned on work in Product.')).toBeVisible();
    await expect(c.getByRole('group', { name: 'Cycles' })).toBeDisabled();
    const length = c.getByRole('textbox', { name: 'Cycle length in days' });
    await expect(length).toBeDisabled();
    await expect(length).toHaveValue('14');
    await expect(length).toHaveAccessibleDescription(
      'Applies to new cycles only. Cycles is off for Product: turn it on in Modules to change this.',
    );
    await expect(c.getByRole('heading', { name: 'Announcements' })).toBeVisible();
    const toOthers = c.getByRole('switch', { name: 'Announcements to other domains' });
    await expect(toOthers).not.toBeChecked();
    await expect(toOthers).toHaveAccessibleDescription(
      'Product’s Admins can also post to domains you choose. Off: they post to Product only.',
    );
    await expect(c.queryByRole('checkbox')).not.toBeInTheDocument();
  },
};

/**
 * The cycle length, with Cycles on: a change counts; an empty field cannot be saved, and goes back to what is saved when it is left.
 * Only digits can be typed.
 */
export const CycleLength: Story = {
  args: { defaultTab: 'settings', settings: CYCLES_ON },
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const length = c.getByRole('textbox', { name: 'Cycle length in days' });
    await expect(length).toBeEnabled();
    await expect(length).toHaveAccessibleDescription('Applies to new cycles only.');
    await userEvent.clear(length);
    await expect(c.getByText('1 unsaved change')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Save Changes' })).toHaveAttribute('aria-disabled', 'true');
    await userEvent.type(length, '2x1');
    await expect(length).toHaveValue('21');
    await expect(c.getByRole('button', { name: 'Save Changes' })).not.toHaveAttribute('aria-disabled');

    await userEvent.clear(length);
    await userEvent.tab();
    await expect(length).toHaveValue('14');
    await expect(c.getByText('No unsaved changes')).toBeVisible();
  },
};

/**
 * Announcements to other domains turned on (s08b): the list of domains, none ticked, and Save Changes stays off until one is. The
 * switch and each tick count. "All domains" takes in every one, so they show ticked and are not chosen one by one.
 */
export const AnnouncementsOn: Story = {
  args: { defaultTab: 'settings' },
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: 'Announcements to other domains' }));
    const list = c.getByRole('group', { name: 'Domains Product’s Admins can post to' });
    const boxes = within(list).getAllByRole('checkbox');
    await expect(boxes).toHaveLength(6);
    for (const box of boxes) await expect(box).not.toBeChecked();
    await expect(c.getByText('1 unsaved change')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Save Changes' })).toHaveAttribute('aria-disabled', 'true');

    await userEvent.click(within(list).getByRole('checkbox', { name: 'Development' }));
    await expect(c.getByText('2 unsaved changes')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Save Changes' })).not.toHaveAttribute('aria-disabled');
    await userEvent.click(within(list).getByRole('checkbox', { name: 'Quality Assurance' }));
    await expect(c.getByText('3 unsaved changes')).toBeVisible();
    /* An inactive domain can be ticked, and says it is inactive. */
    await expect(within(list).getByRole('checkbox', { name: 'Besa Digital Funnels Inactive' })).toBeEnabled();

    const all = within(list).getByRole('checkbox', { name: 'All domains, including ones added later' });
    await userEvent.click(all);
    for (const name of ['Development', 'Quality Assurance', 'BESA Partner']) {
      await expect(within(list).getByRole('checkbox', { name })).toBeChecked();
      await expect(within(list).getByRole('checkbox', { name })).toBeDisabled();
    }
    await expect(all).toHaveFocus();
    await expect(c.getByText('2 unsaved changes')).toBeVisible();
    await userEvent.click(all);
    await expect(within(list).getByRole('checkbox', { name: 'BESA Partner' })).not.toBeChecked();
    await expect(c.getByText('3 unsaved changes')).toBeVisible();

    await userEvent.click(c.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(body().getByText('Changes saved')).toBeVisible(), { timeout: 3000 });
    await expect(args.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ announcements: { toOtherDomains: true, allDomains: false, domains: ['development', 'qa'] } }),
    );
  },
};

/**
 * Deactivate domain asks in red (s09): no ✕, a grey Cancel and a red Deactivate. It applies at once: the button spins, the question
 * closes, the domain reads Inactive, and focus stays on the same button, now Activate domain.
 */
export const DeactivateQuestion: Story = {
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    const button = c.getByRole('button', { name: 'Deactivate domain' });
    await userEvent.click(button);
    let question = await body().findByRole('alertdialog', { name: 'Deactivate Product?' });
    await expect(question).toHaveAccessibleDescription(
      'Admins and Users can’t open Product, and it leaves their domain switcher. Flows with Product on their route stop taking new AVs, ' +
        'and the 2 AVs on a flow at Product’s step wait there until it’s active again. Its AVs, members, flows and settings are kept, ' +
        'and it comes back as it was when you activate it.',
    );
    await expect(within(question).queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    await expect(within(question).getByRole('button', { name: 'Cancel' }).className).toContain('neutral-outline');
    await expect(within(question).getByRole('button', { name: 'Deactivate' }).className).toContain('accent-critical-filled');

    await userEvent.click(within(question).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(body().queryByRole('alertdialog')).not.toBeInTheDocument());
    await waitFor(() => expect(button).toHaveFocus());
    await expect(args.onDeactivate).not.toHaveBeenCalled();

    await userEvent.click(button);
    question = await body().findByRole('alertdialog', { name: 'Deactivate Product?' });
    await userEvent.click(within(question).getByRole('button', { name: 'Deactivate' }));
    await expect(within(question).getByRole('button', { name: 'Deactivate' })).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(body().queryByRole('alertdialog')).not.toBeInTheDocument(), { timeout: 3000 });
    await expect(args.onDeactivate).toHaveBeenCalledTimes(1);
    await expect(c.getByText('Inactive')).toBeVisible();
    await expect(c.getByText('Product is inactive')).toBeVisible();
    /* The same button, in its other words, still focused. */
    await expect(c.getByRole('button', { name: 'Activate domain' })).toBe(button);
    await waitFor(() => expect(button).toHaveFocus());
    /* Nothing went through Save Changes. */
    await expect(c.getByText('No unsaved changes')).toBeVisible();
  },
};

/** A deactivation that fails: the question stays open to try again or cancel, and the domain is still active. */
export const DeactivateFails: Story = {
  render: app({ failDeactivate: true }),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Deactivate domain' }));
    const question = await body().findByRole('alertdialog', { name: 'Deactivate Product?' });
    await userEvent.click(within(question).getByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(within(question).getByRole('button', { name: 'Deactivate' })).not.toHaveAttribute('aria-busy'), {
      timeout: 3000,
    });
    await expect(question).toBeInTheDocument();
    await waitFor(() => expect(within(question).getByRole('button', { name: 'Cancel' })).toBeEnabled());
    await expect(c.getByText('Active')).toBeInTheDocument();
  },
};

/**
 * An inactive domain (s10): the status reads Inactive, an info banner says what that means with the waiting AVs counted, and Activate
 * domain sits where Deactivate was. Its settings can still be changed.
 */
export const Inactive: Story = {
  args: {
    domain: FUNNELS,
    modules: modulesFor('Besa Digital Funnels'),
    otherDomains: OTHER_DOMAINS.filter((d) => d.id !== 'funnels'),
  },
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Besa Digital Funnels' })).toBeVisible();
    await expect(c.getByText('Inactive')).toBeVisible();
    await expect(c.getByText('Besa Digital Funnels is inactive')).toBeVisible();
    await expect(
      c.getByText(
        'Admins and Users can’t open it, and it isn’t in their domain switcher. 2 AVs on a flow wait at its step until it’s active again. ' +
          'Its AVs, members and settings are kept, and you can still change its settings here.',
      ),
    ).toBeVisible();
    await expect(c.getByRole('button', { name: 'Activate domain' }).className).toContain('bg-action-primary-surface-default');
    await expect(c.queryByRole('button', { name: 'Deactivate domain' })).not.toBeInTheDocument();
    await expect(c.getByText('Besa Digital Funnels’ Admins post announcements to Besa Digital Funnels.')).toBeVisible();
    await userEvent.click(c.getByRole('switch', { name: 'Holiday Registry' }));
    await expect(c.getByText('1 unsaved change')).toBeVisible();
  },
};

/** Activate domain applies at once, with no question: it spins, then the domain is Active and focus stays on the same button. */
export const Activate: Story = {
  args: {
    domain: FUNNELS,
    modules: modulesFor('Besa Digital Funnels'),
    otherDomains: OTHER_DOMAINS.filter((d) => d.id !== 'funnels'),
  },
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    const button = c.getByRole('button', { name: 'Activate domain' });
    await userEvent.click(button);
    await expect(body().queryByRole('alertdialog')).not.toBeInTheDocument();
    await expect(body().queryByRole('dialog')).not.toBeInTheDocument();
    await expect(button).toHaveAttribute('aria-busy', 'true');
    await waitFor(() => expect(c.getByText('Active')).toBeVisible(), { timeout: 3000 });
    await expect(args.onActivate).toHaveBeenCalledTimes(1);
    await expect(c.queryByText('Besa Digital Funnels is inactive')).not.toBeInTheDocument();
    await expect(c.getByRole('button', { name: 'Deactivate domain' })).toBe(button);
    await waitFor(() => expect(button).toHaveFocus());
  },
};

/** A save that fails: a critical toast from the app, and the edits stay on the page, ready to try again. */
export const SaveFails: Story = {
  render: app({ failSave: true }),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: 'Dashboard' }));
    await userEvent.click(c.getByRole('button', { name: 'Save Changes' }));
    await expect(c.getByRole('button', { name: 'Save Changes' })).toHaveAttribute('aria-busy', 'true');
    await expect(c.getByRole('switch', { name: 'Dashboard' })).toBeDisabled();
    await waitFor(() => expect(body().getByText('Changes not saved')).toBeVisible(), { timeout: 3000 });
    await expect(c.getByRole('switch', { name: 'Dashboard' })).toBeEnabled();
    await expect(c.getByRole('switch', { name: 'Dashboard' })).not.toBeChecked();
    await expect(c.getByText('1 unsaved change')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Save Changes' })).not.toHaveAttribute('aria-disabled');
    await expect(asksBeforeLeaving()).toBe(true);
  },
};

/** The dirty report, for the app's own leave question (the sidebar, another domain): whether there are changes, and how many. */
export const DirtyReport: Story = {
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(false, 0);
    await userEvent.click(c.getByRole('switch', { name: 'Multipart' }));
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(true, 1);
    await userEvent.click(c.getByRole('switch', { name: 'Holiday Registry' }));
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(true, 2);
    await userEvent.click(c.getByRole('switch', { name: 'Multipart' }));
    await userEvent.click(c.getByRole('switch', { name: 'Holiday Registry' }));
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(false, 0);
  },
};

/** One of each: the questions and the banner say "flow", "AV" and "waits" in the singular. */
export const SingularCounts: Story = {
  args: { ownFlows: 1, passingFlows: 1, waitingAVs: 1 },
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: 'Handoff Flows' }));
    await userEvent.click(c.getByRole('button', { name: 'Save Changes' }));
    const flows = await body().findByRole('dialog', { name: 'Turn off Handoff Flows for Product?' });
    await expect(flows).toHaveAccessibleDescription(
      /on its route: Product’s 1 flow, and 1 flow of another domain that passes through it\./,
    );
    await userEvent.click(within(flows).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(body().queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(c.getByRole('button', { name: 'Deactivate domain' }));
    const deactivate = await body().findByRole('alertdialog', { name: 'Deactivate Product?' });
    await expect(deactivate).toHaveAccessibleDescription(
      /and the 1 AV on a flow at Product’s step waits there until it’s active again\./,
    );
  },
};

/** None to count: the questions leave the counts out rather than say "0 flows". */
export const NothingToCount: Story = {
  args: { ownFlows: 0, passingFlows: 0, waitingAVs: 0 },
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: 'Handoff Flows' }));
    await userEvent.click(c.getByRole('button', { name: 'Save Changes' }));
    const flows = await body().findByRole('dialog', { name: 'Turn off Handoff Flows for Product?' });
    await expect(flows).toHaveAccessibleDescription(
      /^No new AV can start a flow that has Product on its route\. AVs already on a flow finish their route\./,
    );
    await userEvent.click(within(flows).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(body().queryByRole('dialog')).not.toBeInTheDocument());

    await userEvent.click(c.getByRole('button', { name: 'Deactivate domain' }));
    const deactivate = await body().findByRole('alertdialog', { name: 'Deactivate Product?' });
    await expect(deactivate).toHaveAccessibleDescription(
      /Flows with Product on their route stop taking new AVs\. Its AVs, members, flows and settings are kept/,
    );
  },
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = { globals: { theme: 'dark' }, render: app() };

/** Dark, inactive, on the Settings tab with the announcement list open. */
export const DarkThemeInactiveSettings: Story = {
  globals: { theme: 'dark' },
  args: {
    domain: FUNNELS,
    modules: modulesFor('Besa Digital Funnels'),
    otherDomains: OTHER_DOMAINS.filter((d) => d.id !== 'funnels'),
    defaultTab: 'settings',
    settings: { ...SAVED, announcements: { toOtherDomains: true, allDomains: false, domains: ['development', 'design'] } },
  },
  render: app(),
};
