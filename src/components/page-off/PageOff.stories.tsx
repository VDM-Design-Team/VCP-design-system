import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Button } from '../../atoms/button';
import { Sidebar } from '../../patterns/sidebar';
import { TopBar } from '../../patterns/top-bar';
import { AppShell } from '../../templates/app-shell';
import { PageOff } from './PageOff';

const meta = {
  title: 'Components/Feedback/PageOff',
  component: PageOff,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'What a page shows in place of itself when its module is off for the domain: a Prohibit tile, “The Dashboard is off”, ' +
          'and why. Nobody is refused and nothing is lost. A Super Admin is told how to turn it on, with Open Domain settings. ' +
          'It goes in `AppShell`’s `page` slot.',
      },
    },
  },
  args: { page: 'Dashboard', domain: 'Product' },
} satisfies Meta<typeof PageOff>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma 13b: the Dashboard is off for Product, seen by an Admin or a User. Whom to ask, and no button. */
export const ModuleOff: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'The Dashboard is off' })).toBeVisible();
    await expect(
      c.getByText('It’s turned off for Product. Your added values haven’t changed. Ask a Super Admin if it should be on.'),
    ).toBeVisible();
    await expect(c.queryByRole('button')).toBeNull();
  },
};

/** The same for a Super Admin, who can turn it on: how, and Open Domain settings (as Kanban K20). */
export const SuperAdmin: Story = {
  args: { onOpenDomainSettings: fn() },
  play: async ({ args, canvasElement }) => {
    const c = within(canvasElement);
    await expect(
      c.getByText('It’s turned off for Product. Turn it on in Product’s Domain settings to bring it back as it was.'),
    ).toBeVisible();
    await userEvent.click(c.getByRole('button', { name: 'Open Domain settings' }));
    await expect(args.onOpenDomainSettings).toHaveBeenCalledTimes(1);
  },
};

/** Kanban K17: the page needs a module that isn't its own. Cycles is off for Development, and the board needs it. */
export const NeedsAnotherModule: Story = {
  args: { page: 'Kanban Board', noun: 'board', module: 'Cycles', domain: 'Development' },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'The Kanban Board is off' })).toBeVisible();
    await expect(
      c.getByText(
        'Cycles is turned off for Development, and the board needs it. Your added values haven’t changed. Ask a Super Admin if it should be on.',
      ),
    ).toBeVisible();
  },
};

/** Kanban K20: the same for a Super Admin. */
export const NeedsAnotherModuleSuperAdmin: Story = {
  args: { page: 'Kanban Board', noun: 'board', module: 'Cycles', domain: 'Development', onOpenDomainSettings: fn() },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(
      c.getByText(
        'Cycles is turned off for Development, and the board needs it. Turn Cycles on in Development’s Domain settings to bring the board back as it was.',
      ),
    ).toBeVisible();
    await expect(c.getByRole('button', { name: 'Open Domain settings' })).toBeVisible();
  },
};

/** As Figma 13b draws it: in the shell, with no Dashboard row in the rail. A saved link is how anyone gets here. */
export const InTheShell: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => (
    <AppShell
      sidebar={
        <Sidebar
          userType="user"
          active="my-values"
          hiddenRows={['dashboard']}
          showDomainSelector
          domain="Product"
          domains={['Product', 'Development']}
        />
      }
      topBar={<TopBar primaryAction={<Button size="sm">Create Added Value</Button>} notifications={0} user={{ name: 'Francis M.' }} />}
      page={<PageOff {...args} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    await expect(c.queryByRole('button', { name: 'Dashboard' })).not.toBeInTheDocument();
  },
};

export const DarkTheme: Story = { globals: { theme: 'dark' } };
