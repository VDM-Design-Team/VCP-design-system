import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { Button } from '../../atoms/button';
import { Sidebar } from '../../patterns/sidebar';
import { TopBar } from '../../patterns/top-bar';
import { AppShell } from '../../templates/app-shell';
import { AccessDenied } from './AccessDenied';
import { inactiveDomainAccess } from './recipes';

const meta = {
  title: 'Components/Feedback/AccessDenied',
  component: AccessDenied,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'What a page shows in place of itself when it can’t be opened: a red lock, Access Denied, what was refused, and a box ' +
          'saying why and what to do. It goes in `AppShell`’s `page` slot. The words for a switched-off domain come from ' +
          '`inactiveDomainAccess()`.',
      },
    },
  },
  args: inactiveDomainAccess({ domain: 'Product', otherDomains: true }),
} satisfies Meta<typeof AccessDenied>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma 12a: Product was deactivated, and the person has other domains to pick from in the domain menu. No Go Back. */
export const InactiveDomain: Story = {
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Access Denied' })).toBeVisible();
    await expect(c.getByText('Domain: Product')).toBeVisible();
    await expect(c.getByText('Product is inactive, so its pages can’t be opened right now.')).toBeVisible();
    const steps = within(c.getByRole('list')).getAllByRole('listitem');
    await expect(steps).toHaveLength(2);
    await expect(steps[0]).toHaveTextContent('Choose another of your domains in the domain menu.');
    await expect(c.queryByRole('button')).toBeNull();
  },
};

/** Figma 12b: Product was the person's only domain. The box says so, and who to ask. */
export const OnlyDomain: Story = {
  args: inactiveDomainAccess({ domain: 'Product', otherDomains: false }),
  play: async ({ canvasElement }) => {
    const steps = within(within(canvasElement).getByRole('list')).getAllByRole('listitem');
    await expect(steps[1]).toHaveTextContent('Product is your only domain. Contact a SUPER ADMIN if you need it sooner.');
  },
};

/** One page refused, not the domain (Figma Kanban K18): Go Back is there, because the page before still opens. */
export const PageRefused: Story = {
  args: {
    subject: 'Page: Kanban Board',
    reason: 'You don’t have permission to view this page. To access it, you need:',
    /* K18 bolds the page, the domain and SUPER ADMIN. */
    steps: [
      <>
        Access to the <strong>Kanban Board</strong> page in the <strong>Development Domain</strong>.
      </>,
      <>
        Please contact a <strong>SUPER ADMIN</strong> for page access.
      </>,
    ],
    onBack: fn(),
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Go Back' }));
    await expect(args.onBack).toHaveBeenCalledTimes(1);
  },
};

/** Refused on the next request, with the page already open: focus goes to the title, so it is not dropped. */
export const FocusOnArrival: Story = {
  args: { autoFocus: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { name: 'Access Denied' })).toHaveFocus();
  },
};

/** As Figma 12a draws it: in the shell, the domain menu saying "Choose a domain" because the domain was switched off. */
export const InTheShell: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => (
    <AppShell
      sidebar={
        <Sidebar
          userType="user"
          active="assigned"
          showDomainSelector
          domains={['Development', 'Quality Assurance']}
        />
      }
      topBar={<TopBar primaryAction={<Button size="sm">Create Added Value</Button>} notifications={0} user={{ name: 'Francis M.' }} />}
      page={<AccessDenied {...args} />}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    await expect(c.getByRole('button', { name: 'Choose a domain. No domain chosen' })).toBeVisible();
  },
};

export const DarkTheme: Story = { globals: { theme: 'dark' } };
