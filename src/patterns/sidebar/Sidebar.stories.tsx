import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
/* Storybook's own hooks, not React's: a story function can't mix the two,
   and `useArgs` is a Storybook hook. */
import { useArgs, useEffect, useState, useStoryContext } from 'storybook/preview-api';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Sidebar, NAV_BY_USER_TYPE, type SidebarUserType } from './Sidebar';
import { SIDE_BY_SIDE } from '../../lib/story-a11y';

const meta = {
  title: 'Patterns/Sidebar',
  component: Sidebar,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The app’s primary navigation rail — logo, the nav set for whoever is looking, and ' +
          '"Report a problem" pinned to the bottom. Read off the Figma `SideBar` section: ' +
          '**four user types, each with a minimised twin** at 76 against 256 expanded. It owns ' +
          'the nav vocabulary because the design does — twelve named presets, and which rows ' +
          'each type sees is drawn rather than configured.',
      },
    },
  },
  args: { userType: 'user', active: 'dashboard' },
  argTypes: {
    userType: {
      control: 'inline-radio',
      options: ['user', 'user-dev', 'admin', 'admin-dev', 'super-admin'],
    },
    collapsed: { control: 'boolean' },
    showDomainSelector: { control: 'boolean' },
  },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

/* The rail is full-height by design — it fills the viewport beside the page
   content, with "Report a problem" pinned to the bottom. The stories stand it
   in a screen-height frame so that reads the way it will in the app. */
const Stage = ({ children }: { children: React.ReactNode }) => (
  <div className="flex h-screen bg-surface-canvas">{children}</div>
);

/* The floating double-chevron really collapses and expands the rail. Each
   story keeps its own state. On a story's own page it also writes the
   `collapsed` arg and follows it, so the Controls panel and the button stay
   in step. On a Docs page it doesn't write the arg: there Storybook
   re-renders only the primary story on an arg change, and Default appears
   twice sharing one set of args, so writing it made the toggles fight. */
const useCollapseToggle = (fromArgs?: boolean) => {
  const [, updateArgs] = useArgs<{ collapsed?: boolean }>();
  const { viewMode } = useStoryContext();
  const [collapsed, setCollapsed] = useState(!!fromArgs);
  useEffect(() => setCollapsed(!!fromArgs), [fromArgs]);
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    if (viewMode !== 'docs') updateArgs({ collapsed: next });
  };
  return [collapsed, toggle] as const;
};

/** The default rail, as a `user` sees it. */
export const Default: Story = {
  render: (args) => {
    const [active, setActive] = useState('dashboard');
    const [collapsed, toggle] = useCollapseToggle(args.collapsed);
    return (
      <Stage>
        <Sidebar
          {...args}
          collapsed={collapsed}
          active={active}
          onNavigate={setActive}
          onToggleCollapse={toggle}
        />
      </Stage>
    );
  },
};

/** A user reads the Holiday Registry: a top-level row of its own, with the Planning sub-row's key, so one route serves both. */
export const UserHolidayRegistry: Story = {
  args: { userType: 'user', active: 'planning/holiday-registry' },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Holiday Registry' })).toHaveAttribute('aria-current', 'page');
    /* No Planning group in a user's rail. */
    await expect(canvas.queryByRole('button', { name: /^Planning/ })).not.toBeInTheDocument();
  },
};

/** A super admin's Domain Budget: where every domain's points for a quarter are set (Figma's Domain Budget Edit). */
export const SuperAdminDomainBudget: Story = {
  args: { userType: 'super-admin', active: 'domain-budget' },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Domain Budget' })).toHaveAttribute('aria-current', 'page');
  },
};

/** A super admin's Permissions page: what a Project Manager can do (Figma's Project Manager section, 05). It sits under Accounts, where the role is given. */
export const SuperAdminPermissions: Story = {
  args: { userType: 'super-admin', active: 'permissions' },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Permissions' })).toHaveAttribute('aria-current', 'page');
    const rows = canvas.getAllByRole('button').map((b) => b.textContent?.trim());
    await expect(rows.indexOf('Permissions')).toBe(rows.indexOf('Accounts') + 1);
    await expect(rows.indexOf('Domains')).toBe(rows.indexOf('Permissions') + 1);
  },
};

/**
 * All four user types. `Admin Dev` is the one the Claude Design export did
 * not have — it is the only rail with `Planning`.
 */
export const EveryUserType: Story = {
  parameters: { controls: { disable: true }, ...SIDE_BY_SIDE },
  render: () => (
    /* The row is as tall as its tallest rail, not the window: a fixed
       `h-screen` let the longer rails spill past their border whenever the
       preview was shorter than them. The columns stretch to that one height
       and each rail fills its column (`flex-1`), so every rail is the same
       height and "Report a problem" sits at the bottom of each — the gap
       above it, at least the rail's own 32, shows it is pinned there. */
    <div className="flex gap-6 overflow-x-auto bg-surface-canvas p-6">
      {(['user', 'user-dev', 'admin', 'admin-dev', 'super-admin'] as SidebarUserType[]).map((t) => (
        <div key={t} className="flex flex-col gap-2">
          <p className="text-label-sm-medium text-text-tertiary">{t}</p>
          <Sidebar userType={t} active="dashboard" className="flex-1 rounded-md border" />
        </div>
      ))}
    </div>
  ),
};

/**
 * The 76-wide rail. Every row hugs its glyph, keeps its name in a tooltip
 * and in `aria-label`, and a row with sub-items shows a small chevron — opening it
 * shows a flyout beside the row (`Archive`, held open here) rather than growing it.
 */
export const Collapsed: Story = {
  args: { collapsed: true, defaultOpen: ['archive'] },
  render: function Render(args) {
    const [collapsed, toggle] = useCollapseToggle(args.collapsed);
    return (
      <Stage>
        <Sidebar {...args} collapsed={collapsed} onToggleCollapse={toggle} />
      </Stage>
    );
  },
};

/** Expanded and collapsed side by side — the glyphs hold their axis. */
export const BothWidths: Story = {
  parameters: { controls: { disable: true }, ...SIDE_BY_SIDE },
  render: () => (
    /* As tall as the rails' content, not the window, so nothing spills out of
       a short preview — see Every User Type. */
    <div className="flex gap-6 bg-surface-canvas p-6">
      <Sidebar userType="admin-dev" active="planning" className="rounded-md border" />
      <Sidebar userType="admin-dev" active="planning" collapsed className="rounded-md border" />
    </div>
  ),
};

/**
 * Every rail fully expanded — each section with sub-items open — for the
 * user type picked in the controls. `Archive` is in every rail but Super
 * Admin's, `Planning` only in Admin Dev's. Open, a group lifts onto an
 * elevated card — `SidebarItem` does that, not this.
 */
export const FullyExpanded: Story = {
  args: { userType: 'admin-dev' },
  argTypes: { showDomainSelector: { control: false } },
  render: function Render(args) {
    const [collapsed, toggle] = useCollapseToggle(args.collapsed);
    const userType = args.userType ?? 'user';
    const open = NAV_BY_USER_TYPE[userType].filter((i) => i.items?.length).map((i) => i.key);
    return (
      <Stage>
        {/* Keyed by user type: `defaultOpen` is a starting state, so switching
            rails in the controls remounts with that rail's sections open. */}
        <Sidebar
          key={userType}
          {...args}
          collapsed={collapsed}
          defaultOpen={open}
          onToggleCollapse={toggle}
        />
      </Stage>
    );
  },
};

/**
 * The sub-rows are destinations too. Each built-in sub-row has a key
 * (`planning/gantt-chart`, `archive/completed`, …): pressing it calls
 * `onNavigate` with that key, and passing it as `active` marks the row current
 * and opens its group. Here the rail starts on Gantt Chart, and pressing
 * Archive → Completed moves the current page there.
 */
/* Keeps the current page in React state, as an app's router would. */
const RoutedRail = (props: React.ComponentProps<typeof Sidebar>) => {
  const [active, setActive] = React.useState(props.active);
  const [collapsed, setCollapsed] = React.useState(!!props.collapsed);
  return (
    <Sidebar
      {...props}
      active={active}
      onNavigate={setActive}
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed((c) => !c)}
    />
  );
};

export const SubRowNavigation: Story = {
  args: { userType: 'admin-dev', active: 'planning/gantt-chart' },
  argTypes: { showDomainSelector: { control: false } },
  render: (args) => (
    <Stage>
      {/* Keyed so a change in the controls starts the rail afresh. */}
      <RoutedRail key={`${args.userType}-${args.active}-${args.collapsed}`} {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const rail = within(canvasElement);
    /* The current page's group starts open, with its row marked current. */
    await expect(rail.getByRole('button', { name: 'Planning' })).toHaveAttribute('aria-expanded', 'true');
    await expect(rail.getByRole('button', { name: 'Gantt Chart' })).toHaveAttribute('aria-current', 'page');
    /* A sub-row is reported and becomes the current page. */
    await userEvent.click(rail.getByRole('button', { name: 'Archive' }));
    await userEvent.click(rail.getByRole('button', { name: 'Completed' }));
    await expect(rail.getByRole('button', { name: 'Completed' })).toHaveAttribute('aria-current', 'page');
    await expect(rail.getByRole('button', { name: 'Gantt Chart' })).not.toHaveAttribute('aria-current');
  },
};

/**
 * A page that's off for this person has no row (Figma 13a): Page access turns Task Log Trail off for Product's Users, so
 * the rail goes from Drafts to Holiday Registry. The same for a page whose module is off (13b: the Dashboard).
 */
export const PageOff: Story = {
  args: { userType: 'user', active: 'my-values', hiddenRows: ['task-log'] },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const rail = within(canvasElement);
    await expect(rail.queryByRole('button', { name: 'Task Log Trail' })).not.toBeInTheDocument();
    await expect(rail.getByRole('button', { name: 'Drafts' })).toBeVisible();
    await expect(rail.getByRole('button', { name: 'Holiday Registry' })).toBeVisible();
  },
};

/**
 * A sub-row that's off goes, and its group stays for the rows left (Figma 13c): Gantt Chart is off for Development's
 * Admins, so Planning holds Planning List and Holiday Registry.
 */
export const SubRowOff: Story = {
  args: { userType: 'admin-dev', active: 'planning/planning-list', hiddenRows: ['planning/gantt-chart'] },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const rail = within(canvasElement);
    await expect(rail.getByRole('button', { name: 'Planning' })).toHaveAttribute('aria-expanded', 'true');
    await expect(rail.getByRole('button', { name: 'Planning List' })).toHaveAttribute('aria-current', 'page');
    await expect(rail.getByRole('button', { name: 'Holiday Registry' })).toBeVisible();
    await expect(rail.queryByRole('button', { name: 'Gantt Chart' })).not.toBeInTheDocument();
  },
};

/** A group with none of its rows left goes too: all three Planning pages off, so there is no Planning row at all. */
export const GroupOff: Story = {
  args: {
    userType: 'admin-dev',
    active: 'manage',
    hiddenRows: ['planning/planning-list', 'planning/gantt-chart', 'planning/holiday-registry'],
  },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const rail = within(canvasElement);
    await expect(rail.queryByRole('button', { name: 'Planning' })).not.toBeInTheDocument();
    await expect(rail.getByRole('button', { name: 'Manage' })).toHaveAttribute('aria-current', 'page');
  },
};

/* The rows of the main nav, top to bottom, as a reader meets them (a closed group's rows are hidden). */
const rowNames = (canvasElement: HTMLElement) =>
  within(within(canvasElement).getByRole('navigation', { name: 'Main' }))
    .getAllByRole('button')
    .map((row) => row.textContent?.trim());

/**
 * Page access gives Development's Users two Admin pages, Manage AVs and Planning List (Figma 13e). Each row comes in
 * where the Admin Dev rail has it: Planning after Kanban Board, then Manage. Planning holds only what was given, plus
 * Holiday Registry, which moves in from its own row so the page isn't listed twice. Gantt Chart wasn't given.
 */
export const GivenPages: Story = {
  args: {
    userType: 'user-dev',
    active: 'planning/planning-list',
    givenRows: ['manage', 'planning/planning-list'],
    showDomainSelector: true,
    domain: 'Development',
    domains: ['Product', 'Development'],
  },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    const rail = within(canvasElement);
    await expect(rowNames(canvasElement)).toEqual([
      'Dashboard',
      'My Values',
      'Kanban Board',
      'Planning',
      'Planning List',
      'Holiday Registry',
      'Manage',
      'Assigned',
      'Drafts',
      'Task Log Trail',
      'Archive',
    ]);
    await expect(rail.getByRole('button', { name: 'Planning List' })).toHaveAttribute('aria-current', 'page');
    await expect(rail.getAllByRole('button', { name: 'Holiday Registry' })).toHaveLength(1);
    await expect(rail.queryByRole('button', { name: 'Gantt Chart' })).not.toBeInTheDocument();
  },
};

/**
 * Given Manage AVs alone, a User gets Manage where the Admin rail has it, after My Values. Without a Planning page their
 * Holiday Registry keeps its own row.
 */
export const GivenManageOnly: Story = {
  args: { userType: 'user', active: 'manage', givenRows: ['manage'] },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    await expect(rowNames(canvasElement)).toEqual([
      'Dashboard',
      'My Values',
      'Manage',
      'Assigned',
      'Drafts',
      'Task Log Trail',
      'Holiday Registry',
      'Archive',
    ]);
    await expect(within(canvasElement).getByRole('button', { name: 'Manage' })).toHaveAttribute('aria-current', 'page');
  },
};

/**
 * A page that's off isn't given, and brings nothing with it. Development has Cycles off (Planning List, Gantt Chart and
 * the Kanban Board are off) while Page access still gives its Users Planning List and Manage AVs: no Planning group, so
 * Holiday Registry keeps its own row, and Manage comes in after My Values (decided 9 Dec 2026, #564's review).
 */
export const GivenButOff: Story = {
  args: {
    userType: 'user-dev',
    active: 'my-values',
    givenRows: ['manage', 'planning/planning-list'],
    hiddenRows: ['planning/planning-list', 'planning/gantt-chart', 'kanban'],
  },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    await expect(rowNames(canvasElement)).toEqual([
      'Dashboard',
      'My Values',
      'Manage',
      'Assigned',
      'Drafts',
      'Task Log Trail',
      'Holiday Registry',
      'Archive',
    ]);
    await expect(within(canvasElement).queryByRole('button', { name: 'Planning' })).not.toBeInTheDocument();
  },
};

/**
 * **A Project Manager's rail** (Figma's Project Manager section, 10 `2407:2314`; decided 9 Dec 2026): a User's, plus **Manage**, where the
 * Admin rail has it, after My Values. Everything else is the User's own, Holiday Registry included. Manage lists only their projects' AVs.
 */
export const ProjectManager: Story = {
  args: { userType: 'user', active: 'manage', projectManager: true },
  render: (args) => (
    <Stage>
      <Sidebar {...args} />
    </Stage>
  ),
  play: async ({ canvasElement }) => {
    await expect(rowNames(canvasElement)).toEqual([
      'Dashboard',
      'My Values',
      'Manage',
      'Assigned',
      'Drafts',
      'Task Log Trail',
      'Holiday Registry',
      'Archive',
    ]);
    await expect(within(canvasElement).getByRole('button', { name: 'Manage' })).toHaveAttribute('aria-current', 'page');
  },
};

/**
 * In Development, a Project Manager's Manage comes in after Kanban Board, where Admin Dev's rail has it. An Admin who is also a Project
 * Manager keeps the Admin rail (Admin wins, Figma 09): `projectManager` adds nothing there, so Manage is listed once.
 */
export const ProjectManagerInDevelopmentAndAsAdmin: Story = {
  args: { userType: 'user-dev', projectManager: true },
  parameters: SIDE_BY_SIDE,
  render: (args) => (
    <div className="flex gap-6">
      <Stage>
        <Sidebar {...args} label="Project Manager, Development" />
      </Stage>
      <Stage>
        <Sidebar userType="admin" projectManager label="Admin and Project Manager" />
      </Stage>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const names = (label: string) =>
      within(within(canvasElement).getByRole('navigation', { name: label }))
        .getAllByRole('button')
        .map((row) => row.textContent?.trim());
    await expect(names('Project Manager, Development')).toEqual([
      'Dashboard',
      'My Values',
      'Kanban Board',
      'Manage',
      'Assigned',
      'Drafts',
      'Task Log Trail',
      'Holiday Registry',
      'Archive',
    ]);
    await expect(names('Admin and Project Manager')).toEqual([
      'Dashboard',
      'My Values',
      'Manage',
      'Assigned',
      'Drafts',
      'Task Log Trail',
      'Handoff Flows',
      'Archive',
    ]);
  },
};

/**
 * The domain switcher. **Off by default**, matching the design, where it sits
 * in the rail as a hidden layer rather than as part of the default variant.
 */
export const WithDomainSelector: Story = {
  args: {
    showDomainSelector: true,
    domain: 'Product',
    domains: ['Product', 'Development'],
  },
  render: function Render(args) {
    const [collapsed, toggle] = useCollapseToggle(args.collapsed);
    return (
      <Stage>
        <Sidebar {...args} collapsed={collapsed} onToggleCollapse={toggle} />
      </Stage>
    );
  },
  play: async ({ canvasElement }) => {
    const rail = within(canvasElement);
    const trigger = rail.getByRole('button', { name: 'Domain: Product. Change domain' });
    await userEvent.click(trigger);
    const menu = await rail.findByRole('menu');
    /* Flush to the trigger: as wide as it, and no wider (a fixed panel's
       `w-full` once spanned the screen). */
    const t = trigger.getBoundingClientRect();
    const m = menu.getBoundingClientRect();
    await expect(Math.round(m.width)).toBe(Math.round(t.width));
    await expect(Math.round(m.left)).toBe(Math.round(t.left));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

/**
 * No domain chosen: the one the person was in was switched off (Figma 12a, 8 Dec 2026). The switcher says "Choose a
 * domain" and lists the domains they still have; none is marked.
 */
export const NoDomainChosen: Story = {
  args: {
    showDomainSelector: true,
    domain: undefined,
    domains: ['Development', 'Quality Assurance'],
  },
  render: function Render(args) {
    const [collapsed, toggle] = useCollapseToggle(args.collapsed);
    return (
      <Stage>
        <Sidebar {...args} collapsed={collapsed} onToggleCollapse={toggle} />
      </Stage>
    );
  },
  play: async ({ canvasElement }) => {
    const rail = within(canvasElement);
    const trigger = rail.getByRole('button', { name: 'Choose a domain. No domain chosen' });
    await expect(trigger).toHaveTextContent('Choose a domain');
    await userEvent.click(trigger);
    const menu = await rail.findByRole('menu');
    for (const item of within(menu).getAllByRole('menuitemradio')) await expect(item).toHaveAttribute('aria-checked', 'false');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

/* Controls are off in the side-by-side story, so each rail keeps its own
   collapsed state and the two toggle independently. */
const ToggleableRail = () => {
  const [collapsed, setCollapsed] = React.useState(false);
  return (
    <Sidebar
      userType="admin"
      active="my-values"
      collapsed={collapsed}
      onToggleCollapse={() => setCollapsed((c) => !c)}
    />
  );
};

/** Every fill is a token, so dark comes free. */
export const LightAndDark: Story = {
  parameters: { controls: { disable: true }, ...SIDE_BY_SIDE },
  render: () => (
    <div className="grid grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined}>
          <div className="flex h-screen bg-surface-canvas">
            <ToggleableRail />
          </div>
        </div>
      ))}
    </div>
  ),
};

/** **Deleted** is the last page under Archive, in every rail that has Archive (AV VCP-14510): an Admin's and a User's alike. The page is
 * called **Deleted Values**; what each person sees there is the page's to say. */
export const Deleted: Story = {
  args: { userType: 'admin', active: 'archive/deleted' },
  parameters: SIDE_BY_SIDE,
  render: (args) => (
    <div className="flex gap-6">
      <Stage>
        <Sidebar {...args} label="Admin" />
      </Stage>
      <Stage>
        <Sidebar userType="user" active="archive/deleted" label="User" />
      </Stage>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const rail = (name: string) => within(within(canvasElement).getByRole('navigation', { name }));
    await expect(rail('Admin').getByRole('button', { name: 'Deleted' })).toHaveAttribute('aria-current', 'page');
    await expect(rail('User').getByRole('button', { name: 'Deleted' })).toHaveAttribute('aria-current', 'page');
  },
};
