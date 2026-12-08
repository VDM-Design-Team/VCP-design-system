import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, screen, userEvent, within } from 'storybook/test';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import type { DomainCardItem } from '../domain-card';
import type { TagManagementList } from '../tag-management';
import { DomainsPage, type DomainsPageProps } from './DomainsPage';

const rows = (...labels: string[]): DomainCardItem[] => labels.map((label) => ({ id: label, label }));

/**
 * The Super Admin's three lists. Projects (today's Global Tags, moved over) and Categories are the same in every domain: the AV form's
 * Project field and the Tags field's Category group read them (AV VCP-14316, Figma `2357:26455`).
 */
const LISTS: TagManagementList[] = [
  { id: 'domains', title: 'Domains', kind: 'domain', items: rows('Product', 'BESA Content', 'BESA Partner') },
  {
    id: 'projects',
    title: 'Projects',
    noun: 'Project',
    items: rows('VCP', 'OfferPump', 'WHU', 'NT', 'CAF', 'QA1000', 'SelfieCash', 'OfferPump MA', 'Peathena', 'Landers', 'COJ'),
  },
  { id: 'categories', title: 'Categories', noun: 'Category', items: rows('Bug', 'Improvement', 'New Feature') },
];

/** What the app does: it owns the lists, and changes them when it is asked. */
function Page(props: Omit<DomainsPageProps, 'management'>) {
  const [lists, setLists] = React.useState(LISTS);
  const change = (id: string, fn: (items: DomainCardItem[]) => DomainCardItem[]) =>
    setLists((all) => all.map((l) => (l.id === id ? { ...l, items: fn(l.items) } : l)));
  return (
    <DomainsPage
      {...props}
      management={{
        lists,
        onAdd: (list, name) => change(list.id, (items) => [...items, { id: name, label: name }]),
        onRename: (list, item, name) => change(list.id, (items) => items.map((i) => (i.id === item.id ? { ...i, label: name } : i))),
        onDelete: (list, item) => change(list.id, (items) => items.filter((i) => i.id !== item.id)),
      }}
    />
  );
}

const meta = {
  title: 'Patterns/DomainsPage',
  component: DomainsPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'The main content of the Super Admin’s Domains page: the title, then the Domains, Projects and Categories cards with their dialogs, laid out once. It goes in `AppShell`’s `page` slot; the app only passes the lists.',
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-surface-canvas">
        <Story />
      </div>
    ),
  ],
  render: () => <Page />,
} satisfies Meta<typeof DomainsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The page: its title, then the three lists. **Add New** opens the dialog, and the new name lands in its card. */
export const Default: Story = {
  args: { management: { lists: LISTS } },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Domains' })).toBeVisible();
    const domains = c.getByRole('region', { name: 'Domains' });
    await expect(c.getByRole('region', { name: 'Projects' })).toBeVisible();
    await expect(c.getByRole('region', { name: 'Categories' })).toBeVisible();

    await userEvent.click(within(domains).getByRole('button', { name: /Add New/ }));
    const dialog = await screen.findByRole('dialog', { name: /Add a new Domain/ });
    await userEvent.type(within(dialog).getByRole('textbox'), 'Content Studio');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Submit' }));
    await expect(await within(domains).findByText('Content Studio')).toBeVisible();
  },
};

export const DarkTheme: Story = { args: { management: { lists: LISTS } }, globals: { theme: 'dark' } };
