import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { DomainCard, type DomainCardItem } from './DomainCard';

const meta = {
  title: 'Patterns/DomainCard',
  component: DomainCard,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'One list in Tag Management — a titled card, an “Add New” button, and rows. The seven ' +
          'cards in the design are this one component with different titles and rows. Draggable ' +
          'rows reorder by pointer or by ↑ / ↓ on their grip.',
      },
    },
  },
  args: { title: 'Domains', items: [] },
  decorators: [
    (Story) => (
      <div className="w-100">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DomainCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const items = (...labels: string[]): DomainCardItem[] =>
  labels.map((label) => ({ id: label, label }));

export const Domains: Story = {
  args: {
    title: 'Domains',
    items: items('Design', 'BESA Content', 'BESA Partner'),
    onAdd: fn(),
    onEdit: fn(),
    onDelete: fn(),
  },
};

/** Super Admin sees these two; Design Admin sees the rest — the page decides, not the card. */
export const GlobalTags: Story = {
  args: { ...Domains.args, title: 'Global Tags', items: items('Bug', 'New Feature', 'Improvement') },
};

export const OneRow: Story = {
  args: { ...Domains.args, title: 'Domain Tags', items: items('General Design') },
};

const STATUS: DomainCardItem[] = [
  { id: 'pending', label: 'Pending', variant: 'locked' },
  { id: 'accepted', label: 'Accepted', variant: 'locked' },
  { id: 'initiated', label: 'Initiated', variant: 'locked' },
  { id: 'progress', label: 'In Progress', variant: 'draggable' },
  { id: 'review-design', label: 'Design Review', variant: 'draggable' },
  { id: 'review', label: 'Review', variant: 'locked' },
  { id: 'completed', label: 'Completed', variant: 'locked' },
];

/** Locked built-ins around two draggable rows; only the draggable ones move, and only among themselves. */
export const Status: Story = {
  args: { ...Domains.args, title: 'Status', items: STATUS },
  render: function StatusStory(args) {
    const [rows, setRows] = React.useState(args.items);
    return (
      <DomainCard
        {...args}
        items={rows}
        onReorder={(ids) => setRows(ids.map((id) => rows.find((row) => row.id === id)!))}
      />
    );
  },
};

export const WithoutAdd: Story = {
  args: { ...Domains.args, onAdd: undefined },
};

export const DarkTheme: Story = {
  ...Status,
  globals: { theme: 'dark' },
};

/**
 * Keyboard moves are deliberate: an arrow key alone does nothing. Space picks the row up, ↓ moves
 * it (announced, focus stays), Space drops it — only then does `onReorder` fire — and Escape puts
 * it back without firing at all.
 */
export const ReorderingByKeyboard: Story = {
  ...Status,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const grip = () => canvas.getByRole('button', { name: 'Move In Progress' });
    const names = () => canvas.getAllByRole('listitem').map((li) => li.textContent);
    const at = (text: string) => names().findIndex((name) => name?.includes(text));

    grip().focus();
    await userEvent.keyboard('{ArrowDown}');
    /* Not picked up: nothing moved. */
    await expect(at('In Progress')).toBeLessThan(at('Design Review'));

    await userEvent.keyboard(' ');
    await expect(grip()).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('status')).toHaveTextContent('In Progress moved to position 2 of 2');
    await expect(grip()).toHaveFocus();
    await expect(at('Design Review')).toBeLessThan(at('In Progress'));
    /* Last among the draggable rows: a locked row is never passed. */
    await userEvent.keyboard('{ArrowDown}');
    await expect(at('In Progress')).toBeLessThan(at('ReviewDefault'));

    /* Escape puts it back. */
    await userEvent.keyboard('{Escape}');
    await expect(grip()).toHaveAttribute('aria-pressed', 'false');
    await expect(at('In Progress')).toBeLessThan(at('Design Review'));

    /* Pick up, move, drop: the order sticks. */
    await userEvent.keyboard(' {ArrowDown} ');
    await expect(canvas.getByRole('status')).toHaveTextContent('In Progress dropped at position 2 of 2');
    await expect(at('Design Review')).toBeLessThan(at('In Progress'));
  },
};

/**
 * Dragging a row with the pointer: the picture under the pointer is that row alone, lifted off the card (elevated
 * surface, radius, menu shadow), not the card around and below it, which Chrome's own snapshot took in (decided
 * 26 Nov 2026). The copy is drawn out of sight and removed once the browser has its picture.
 */
export const DragPreviewIsTheRow: Story = {
  ...Status,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = canvas.getByRole('button', { name: 'Move In Progress' }).closest<HTMLElement>('[draggable="true"]')!;
    const data = new DataTransfer();
    let image: { el: Element; x: number; y: number } | null = null;
    data.setDragImage = (el, x, y) => {
      image = { el, x, y };
    };
    const box = row.getBoundingClientRect();
    row.dispatchEvent(
      new DragEvent('dragstart', {
        bubbles: true,
        cancelable: true,
        dataTransfer: data,
        clientX: box.left + 12,
        clientY: box.top + 10,
      }),
    );
    await expect(image).not.toBeNull();
    const { el, x, y } = image!;
    /* A copy of the row (the same words, the same size), not the row itself and not the card. */
    await expect(el).not.toBe(row);
    await expect(el.textContent).toBe(row.textContent);
    await expect(Math.round(el.getBoundingClientRect().height)).toBe(Math.round(box.height));
    await expect(el).toHaveAttribute('aria-hidden', 'true');
    await expect(el.querySelector('[id]')).toBeNull();
    /* Held where the pointer took it. */
    await expect([Math.round(x), Math.round(y)]).toEqual([12, 10]);
    /* Gone once the browser has its picture. */
    await waitFor(() => expect(el.isConnected).toBe(false));
    row.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: data }));
  },
};

const DOMAINS: DomainCardItem[] = [
  { id: 'product', label: 'Product', status: 'active', address: 'product.valuechainplus.com' },
  { id: 'development', label: 'Development', status: 'active', address: 'development.valuechainplus.com' },
  { id: 'design', label: 'Design', status: 'active', address: 'design.valuechainplus.com' },
  { id: 'qa', label: 'Quality Assurance', status: 'active', address: 'quality-assurance.valuechainplus.com' },
  { id: 'besa-content', label: 'BESA Content', status: 'active', address: 'besa-content.valuechainplus.com' },
  { id: 'besa-partner', label: 'BESA Partner', status: 'active', address: 'besa-partner.valuechainplus.com' },
  { id: 'funnels', label: 'Besa Digital Funnels', status: 'inactive', address: 'besa-digital-funnels.valuechainplus.com' },
];

/** The query is the page's: this harness holds it, as the Domains page does. */
function SearchableDomains({ initial = '', ...args }: React.ComponentProps<typeof DomainCard> & { initial?: string }) {
  const [query, setQuery] = React.useState(initial);
  return <DomainCard {...args} query={query} onQueryChange={setQuery} />;
}

/**
 * The Super Admin's Domains list (V2 Domains AV VCP-14294, designed 3 Dec 2026): a search in the card, each domain's status in
 * words and its address, and one ⋯ on every row: Settings, Rename and Delete. Inactive domains stay in the list.
 */
export const DomainsWithSearch: Story = {
  args: { title: 'Domains', items: DOMAINS, onAdd: fn(), onSettings: fn(), onEdit: fn(), onDelete: fn() },
  render: (args) => <SearchableDomains {...args} />,
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    const search = c.getByRole('searchbox', { name: 'Search domains by name or address' });
    await expect(c.getAllByRole('listitem')).toHaveLength(7);
    await expect(c.getByText('Inactive')).toBeVisible();
    /* By name, whatever the case. */
    await userEvent.type(search, 'DEV');
    await expect(c.getAllByRole('listitem')).toHaveLength(1);
    await expect(c.getByRole('status')).toHaveTextContent('1 match');
    await userEvent.click(c.getByRole('button', { name: 'Actions for Development' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Settings' }));
    await expect(args.onSettings).toHaveBeenCalledWith(expect.objectContaining({ id: 'development' }));
    /* The ✕ empties it and keeps focus in the field. */
    await userEvent.click(c.getByRole('button', { name: 'Clear search' }));
    await expect(search).toHaveValue('');
    await expect(search).toHaveFocus();
    await expect(c.getAllByRole('listitem')).toHaveLength(7);
  },
};

/** A pasted URL finds its domain by the host. */
export const SearchByPastedUrl: Story = {
  args: { ...DomainsWithSearch.args },
  render: (args) => <SearchableDomains {...args} initial="https://quality-assurance.valuechainplus.com/avs?tab=all" />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getAllByRole('listitem')).toHaveLength(1);
    await expect(c.getByText('Quality Assurance')).toBeVisible();
  },
};

/** Nothing matches: the card says so, and Clear search empties the field and puts focus back in it. */
export const SearchNoMatch: Story = {
  args: { ...DomainsWithSearch.args },
  render: (args) => <SearchableDomains {...args} initial="marketing" />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { name: 'No domains match your search' })).toBeVisible();
    await expect(c.getByText('Search by a domain’s name or its address.')).toBeVisible();
    await waitFor(() => expect(c.getByRole('status')).toHaveTextContent('No domains match your search'));
    /* The ✕ in the field and the button under the message do the same; this is the button. */
    const [, clear] = c.getAllByRole('button', { name: 'Clear search' });
    await userEvent.click(clear);
    const search = c.getByRole('searchbox', { name: 'Search domains by name or address' });
    await expect(search).toHaveValue('');
    await expect(search).toHaveFocus();
    await expect(c.getAllByRole('listitem')).toHaveLength(7);
  },
};
