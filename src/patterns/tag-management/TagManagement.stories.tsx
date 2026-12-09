import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import type { DomainCardItem } from '../domain-card';
import { TagManagement, type TagManagementList, type TagManagementProps } from './TagManagement';

/** A row's actions are in its ⋯ menu: open it, then choose. */
async function chooseAction(scope: ReturnType<typeof within>, row: string, action: string | RegExp) {
  await userEvent.click(scope.getByRole('button', { name: `Actions for ${row}` }));
  await userEvent.click(await screen.findByRole('menuitem', { name: action }));
}


const rows = (...labels: string[]): DomainCardItem[] => labels.map((label) => ({ id: label, label }));

const DOMAINS: TagManagementList = { id: 'domains', title: 'Domains', kind: 'domain', items: rows('Product', 'BESA Content', 'BESA Partner') };
/* The Super Admin's two lists every domain shares (AV VCP-14316, 8 Dec 2026): Projects (today's Global Tags, moved over) and Categories. */
const PROJECTS: TagManagementList = { id: 'projects', title: 'Projects', noun: 'Project', items: rows('VCP', 'OfferPump', 'WHU', 'NT', 'CAF') };
const CATEGORIES: TagManagementList = { id: 'categories', title: 'Categories', noun: 'Category', items: rows('Bug', 'Improvement', 'New Feature') };
const DOMAIN_TAGS: TagManagementList = { id: 'domain-tags', title: 'Domain Tags', items: rows('General Design') };
const ROLES: TagManagementList = { id: 'roles', title: 'Roles', noun: 'Role', items: rows('Product Designer', 'Senior Product Designer', 'Design Lead') };
const STATUS: TagManagementList = {
  id: 'status',
  title: 'Status',
  noun: 'Status',
  items: [
    { id: 'pending', label: 'Pending', variant: 'locked' },
    { id: 'accepted', label: 'Accepted', variant: 'locked' },
    { id: 'progress', label: 'In Progress', variant: 'draggable' },
    { id: 'review-design', label: 'Design Review', variant: 'draggable' },
    { id: 'completed', label: 'Completed', variant: 'locked' },
  ],
};
const ASSIGNEE_TYPES: TagManagementList = { id: 'assignee-types', title: 'Assignee Types', noun: 'Assignee Type', items: rows('Designer', 'Reviewer') };

/** Super Admin sees Domains, Projects and Categories; a domain's Admin (Product Admin here) the rest. Which lists show is the page's choice. */
const SUPER_ADMIN = [DOMAINS, PROJECTS, CATEGORIES];
const PRODUCT_ADMIN = [DOMAIN_TAGS, ROLES, STATUS, ASSIGNEE_TYPES];

/** What a page does: it owns the lists and changes them when it is asked. */
function Harness({ initial, request, ...props }: Omit<TagManagementProps, 'lists'> & { initial: readonly TagManagementList[]; request?: () => Promise<unknown> | void }) {
  const [lists, setLists] = React.useState(initial);
  const change = (id: string, fn: (items: DomainCardItem[]) => DomainCardItem[]) =>
    setLists((all) => all.map((l) => (l.id === id ? { ...l, items: fn(l.items) } : l)));
  return (
    <TagManagement
      {...props}
      lists={lists}
      onAdd={async (list, name) => {
        await request?.();
        change(list.id, (items) => [...items, { id: name, label: name }]);
        props.onAdd?.(list, name);
      }}
      onRename={async (list, item, name) => {
        await request?.();
        change(list.id, (items) => items.map((i) => (i.id === item.id ? { ...i, label: name } : i)));
        props.onRename?.(list, item, name);
      }}
      onDelete={async (list, item) => {
        await request?.();
        change(list.id, (items) => items.filter((i) => i.id !== item.id));
        props.onDelete?.(list, item);
      }}
      onReorder={(list, ids) => {
        change(list.id, (items) => ids.map((id) => items.find((i) => i.id === id)!));
        props.onReorder?.(list, ids);
      }}
    />
  );
}

const meta = {
  title: 'Patterns/TagManagement',
  component: TagManagement,
  parameters: {
    layout: 'padded',
    docs: {
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'The Admin Panel tab of Settings: the lists an admin keeps, as a grid of cards, and the dialogs behind them (add, rename, delete). ' +
          'The page passes the lists and answers `onAdd`, `onRename`, `onDelete` and `onReorder`; a callback may return a promise.',
      },
    },
  },
  args: { lists: SUPER_ADMIN },
  decorators: [
    (Story) => (
      <div className="bg-surface-canvas p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TagManagement>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Super Admin: Domains, Projects and Categories. */
export const SuperAdmin: Story = {
  render: (args) => <Harness initial={args.lists} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { name: 'Domains' })).toBeVisible();
    await expect(c.getByRole('heading', { name: 'Projects' })).toBeVisible();
    await expect(c.getByRole('heading', { name: 'Categories' })).toBeVisible();
    await expect(c.getAllByRole('button', { name: 'Add New' })).toHaveLength(3);
  },
};

/** Product Admin: the other four, without Projects (only the Super Admin changes those). The fourth wraps under the first three. */
export const ProductAdmin: Story = {
  args: { lists: PRODUCT_ADMIN },
  render: (args) => <Harness initial={args.lists} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getAllByRole('heading').map((h) => h.textContent)).toEqual(['Domain Tags', 'Roles', 'Status', 'Assignee Types']);
  },
};

/** Add New opens "Add a new Category"; the name is trimmed, the row appears, and focus is back on the button that opened it. */
export const AddingACategory: Story = {
  render: (args) => <Harness initial={args.lists} onAdd={fn()} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const card = within(c.getByRole('heading', { name: 'Categories' }).closest('section')!);
    const add = card.getByRole('button', { name: 'Add New' });
    await userEvent.click(add);
    const dialog = await screen.findByRole('dialog', { name: 'Add a new Category' });
    await userEvent.type(within(dialog).getByLabelText('Category Name'), '  Chore  ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await expect(card.getByText('Chore')).toBeVisible();
    await waitFor(() => expect(add).toHaveFocus());
  },
};

/**
 * A list says what it holds (`noun`), and its dialogs use that word: a role is added, renamed and deleted as a **role**, never as a tag.
 * Figma draws only "Add New Tag"; without the word every list that is not a domain would say Tag.
 */
export const EachListSaysItsOwnWord: Story = {
  args: { lists: PRODUCT_ADMIN },
  render: (args) => <Harness initial={args.lists} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const card = within(c.getByRole('heading', { name: 'Roles' }).closest('section')!);
    await userEvent.click(card.getByRole('button', { name: 'Add New' }));
    const add = await screen.findByRole('dialog', { name: 'Add a new Role' });
    await expect(within(add).getByLabelText('Role Name')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await chooseAction(card, 'Design Lead', 'Rename');
    await expect(await screen.findByRole('dialog', { name: 'Rename Role' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await chooseAction(card, 'Design Lead', /Delete/);
    const question = await screen.findByRole('alertdialog', { name: 'Are you sure you want to delete this role?' });
    await expect(within(question).getByRole('textbox', { name: 'Role' })).toHaveValue('Design Lead');
    /* A list with no word of its own is still a tag list. */
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    const tags = within(c.getByRole('heading', { name: 'Domain Tags' }).closest('section')!);
    await userEvent.click(tags.getByRole('button', { name: 'Add New' }));
    await expect(await screen.findByRole('dialog', { name: 'Add a new Tag' })).toBeVisible();
  },
};

/** A domain's Add New says "Add a new Domain". */
export const AddingADomain: Story = {
  render: (args) => <Harness initial={args.lists} />,
  play: async ({ canvasElement }) => {
    const card = within(within(canvasElement).getByRole('heading', { name: 'Domains' }).closest('section')!);
    await userEvent.click(card.getByRole('button', { name: 'Add New' }));
    await expect(await screen.findByRole('dialog', { name: 'Add a new Domain' })).toBeVisible();
  },
};

/** Rename, in a row's ⋯ menu: the same form, starting as the current name. */
export const RenamingACategory: Story = {
  render: (args) => <Harness initial={args.lists} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await chooseAction(c, 'Bug', 'Rename');
    const dialog = await screen.findByRole('dialog', { name: 'Rename Category' });
    const name = within(dialog).getByLabelText('Category Name');
    await expect(name).toHaveValue('Bug');
    await userEvent.clear(name);
    await userEvent.type(name, 'Defect');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(c.getByText('Defect')).toBeVisible());
    await expect(c.queryByText('Bug')).toBeNull();
  },
};

/** A category's delete asks first, with the system's confirmation. The row goes, and focus lands on the card's Add New, not nowhere. */
export const DeletingACategory: Story = {
  render: (args) => <Harness initial={args.lists} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const card = within(c.getByRole('heading', { name: 'Categories' }).closest('section')!);
    await chooseAction(card, 'Bug', /Delete/);
    const dialog = await screen.findByRole('alertdialog', { name: 'Are you sure you want to delete this category?' });
    await expect(within(dialog).getByRole('textbox', { name: 'Category' })).toHaveValue('Bug');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(card.queryByText('Bug')).toBeNull());
    await waitFor(() => expect(card.getByRole('button', { name: 'Add New' })).toHaveFocus());
  },
};

/** A domain's delete is Tag Management's own question, with the domain's name. */
export const DeletingADomain: Story = {
  render: (args) => <Harness initial={args.lists} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await chooseAction(c, 'BESA Partner', /Delete/);
    const dialog = await screen.findByRole('alertdialog', { name: 'Are you sure you want to delete this domain?' });
    await expect(within(dialog).getByRole('textbox', { name: 'Domain' })).toHaveValue('BESA Partner');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    await expect(c.getByText('BESA Partner')).toBeVisible();
  },
};

/** The request fails: the dialog stays open so the person can try again, and nothing was added. */
export const WhenTheRequestFails: Story = {
  render: (args) => (
    <Harness
      initial={args.lists}
      request={async () => {
        throw new Error('Could not save');
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const card = within(c.getByRole('heading', { name: 'Categories' }).closest('section')!);
    await userEvent.click(card.getByRole('button', { name: 'Add New' }));
    const dialog = await screen.findByRole('dialog', { name: 'Add a new Category' });
    await userEvent.type(within(dialog).getByLabelText('Category Name'), 'Chore');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Submit' })).toBeEnabled());
    await expect(screen.getByRole('dialog', { name: 'Add a new Category' })).toBeVisible();
    await expect(card.queryByText('Chore')).toBeNull();
  },
};

/** The draggable Status rows reorder, and the page hears the whole new order. */
export const Reordering: Story = {
  args: { lists: [STATUS] },
  render: (args) => <Harness initial={args.lists} onReorder={fn()} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const grip = c.getByRole('button', { name: 'Move In Progress' });
    grip.focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard(' ');
    /* Design Review now comes before In Progress in the page. */
    const before = c.getByText('Design Review').compareDocumentPosition(c.getByText('In Progress'));
    await expect(before & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  },
};

/** Without the callbacks the cards only read: no Add New, no ⋯. */
export const ReadOnly: Story = {
  args: { lists: SUPER_ADMIN },
  render: (args) => <TagManagement lists={args.lists} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.queryByRole('button', { name: 'Add New' })).toBeNull();
    await expect(c.queryByRole('button', { name: /^Actions for / })).toBeNull();
  },
};

export const DarkTheme: Story = {
  args: { lists: PRODUCT_ADMIN },
  render: (args) => <Harness initial={args.lists} />,
  globals: { theme: 'dark' },
};

const V2_DOMAINS: TagManagementList = {
  id: 'domains',
  title: 'Domains',
  kind: 'domain',
  items: [
    { id: 'product', label: 'Product', status: 'active', address: 'product.valuechainplus.com' },
    { id: 'development', label: 'Development', status: 'active', address: 'development.valuechainplus.com' },
    { id: 'funnels', label: 'Besa Digital Funnels', status: 'inactive', address: 'besa-digital-funnels.valuechainplus.com' },
  ],
};

/** The address a name makes. A placeholder until engineering confirms how domains are provisioned. */
const addressOf = (name: string) => `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.valuechainplus.com`;

/**
 * What the Domains page does in V2: it holds the search and checks each new name's address. A name whose address another domain
 * has comes back Taken, and Submit (which checks again) keeps the dialog open.
 */
function DomainsV2Harness({ onSettings }: { onSettings?: TagManagementProps['onSettings'] }) {
  const [items, setItems] = React.useState(V2_DOMAINS.items);
  const [query, setQuery] = React.useState('');
  const [name, setName] = React.useState('');
  const [checked, setChecked] = React.useState('');
  React.useEffect(() => {
    const id = window.setTimeout(() => setChecked(name), 300);
    return () => window.clearTimeout(id);
  }, [name]);
  const owner = items.find((i) => i.address === addressOf(name));
  const state = !name.trim() ? 'empty' : checked !== name ? 'checking' : owner ? 'taken' : 'available';
  return (
    <TagManagement
      lists={[{ ...V2_DOMAINS, items, query, onQueryChange: setQuery }]}
      onSettings={onSettings}
      onRename={() => {}}
      onDelete={() => {}}
      onAdd={async (_list, added) => {
        if (items.some((i) => i.address === addressOf(added))) throw new Error('taken');
        setItems((all) => [...all, { id: added, label: added, status: 'active', address: addressOf(added) }]);
        setName('');
      }}
      domainAddress={{ state, address: addressOf(name), takenBy: owner?.label, onNameChange: setName }}
    />
  );
}

/**
 * V2's Domains list (VCP-14294, designed 3 Dec 2026; FigJam Admin · 06): each domain's status and address, Settings on each row,
 * a search in the card, and "Add a new Domain" with the address the name makes.
 */
export const DomainsListV2: Story = {
  render: () => <DomainsV2Harness onSettings={fn()} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('searchbox', { name: 'Search domains by name or address' })).toBeVisible();
    await expect(c.getByText('Inactive')).toBeVisible();
    await chooseAction(c, 'Product', 'Settings');
  },
};

/** "Add a new Domain": Checking, then Available; a name another domain's address already has is Taken, and Submit keeps the dialog open. */
export const AddingADomainWithItsAddress: Story = {
  render: () => <DomainsV2Harness />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Add New' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Add a new Domain' }));
    await expect(dialog.getByText('Type a name to see its address')).toBeVisible();
    const field = dialog.getByRole('textbox', { name: 'Domain Name' });
    await userEvent.type(field, 'Product');
    await waitFor(() => expect(dialog.getByRole('status')).toHaveTextContent('Product already has this address. Choose another name.'));
    /* Submit stays on, checks again, and the dialog stays open. */
    await userEvent.click(dialog.getByRole('button', { name: 'Submit' }));
    await expect(screen.getByRole('dialog', { name: 'Add a new Domain' })).toBeVisible();
    await userEvent.type(field, ' Ops');
    await expect(dialog.getByRole('status')).toHaveTextContent('Checking the address…');
    await waitFor(() => expect(dialog.getByRole('status')).toHaveTextContent('Available'));
    await expect(dialog.getByText('product-ops.valuechainplus.com')).toBeVisible();
    await userEvent.click(dialog.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(c.getByText('Product Ops')).toBeVisible();
  },
};
