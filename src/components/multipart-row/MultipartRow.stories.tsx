import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { MultipartRow, MultipartRowGroup } from './MultipartRow';

const meta = {
  title: 'Components/Data Display/MultipartRow',
  component: MultipartRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One part of a multipart Added Value: its number, title, assignee, capacity points, due date and status. The number turns green ' +
          'when the part is completed. It does nothing itself: pressing the title only asks.',
      },
    },
  },
  args: {
    number: 1,
    title: 'Some custom title',
    assignee: { name: 'Marvin R' },
    capacityPoints: 10,
    dueDate: '2025-10-01',
    customStatus: 'Ready for Deploy',
    onOpen: fn(),
    onEditTitle: fn(),
  },
  /* A row is a subgrid: it always lives in a `MultipartRowGroup`. */
  render: (args) => (
    <div className="max-w-5xl">
      <MultipartRowGroup>
        <MultipartRow {...args} />
      </MultipartRowGroup>
    </div>
  ),
  decorators: [
    (Story) => (
      <div className="bg-surface-canvas p-6">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MultipartRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma's row: the number, the title, the avatar, "10 CP", "Due Date:" and the date, a rule, and the status. */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await expect(c.getByText('10 CP')).toBeVisible();
    await expect(c.getByText('Due Date:')).toBeVisible();
    await expect(c.getByText('01/10/2025')).toBeVisible();
    await expect(c.getByText('Ready for Deploy')).toBeVisible();
    /* The title is the button; its name says which part it is. */
    await userEvent.click(c.getByRole('button', { name: 'Part 1: Some custom title' }));
    await expect(args.onOpen).toHaveBeenCalled();
  },
};

/** Completed: the number is green, the status is the spine's own. */
export const Completed: Story = {
  args: { number: 2, status: 'Completed', customStatus: undefined },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('Completed')).toBeVisible();
    const num = canvasElement.querySelector('[aria-hidden="true"]') as HTMLElement;
    await expect(num.className).toContain('success');
  },
};

/** A part just added: no assignee, no points and no date yet. */
export const Empty: Story = {
  args: { number: 4, title: '(4/4) Parent AV Title is Here', assignee: undefined, capacityPoints: null, dueDate: undefined, customStatus: undefined, status: 'Accepted' },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByText('- CP')).toBeVisible();
    await expect(c.getByText('-', { selector: 'span' })).toBeVisible();
  },
};

/** A long title is cut with an ellipsis; the row keeps its shape. */
export const LongTitle: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { title: '(1/3) Parent AV title that is far too long to fit beside everything else in this row of the section' },
};

/**
 * Hovering the row shows an edit button after the title (Figma's `_Edit_Child_Part_Title_IconButton`); it also shows when anything in the row has
 * focus, and always on a touch screen. It only asks: the page opens `ChildPartModal`.
 */
export const EditButton: Story = {
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    const edit = c.getByRole('button', { name: 'Edit title of part 1' });
    const wrapper = edit.parentElement as HTMLElement;
    const title = c.getByRole('button', { name: 'Part 1: Some custom title' });
    /* Not shown at rest, and taking no room: the title has the whole cell. */
    await expect(getComputedStyle(wrapper).opacity).toBe('0');
    await expect(wrapper.getBoundingClientRect().width).toBe(0);
    const restWidth = title.getBoundingClientRect().width;
    /* A keyboard user reaches it, and focus reveals it (so do hover and a touch screen — CSS `:hover` cannot be driven from here): it opens to 24. */
    await userEvent.tab();
    await userEvent.tab();
    await expect(edit).toHaveFocus();
    await waitFor(() => expect(getComputedStyle(wrapper).opacity).toBe('1'));
    await expect(Math.round(wrapper.getBoundingClientRect().width)).toBe(24);
    /* The title does not grow. Within a pixel: layout lands on sub-pixel widths that shift by a fraction when the row reflows (Chromatic's
       Linux Chrome measured 134.75 against 134.34), and a fraction is not growth. */
    await expect(title.getBoundingClientRect().width).toBeLessThanOrEqual(restWidth + 1);
    await userEvent.click(edit);
    await expect(args.onEditTitle).toHaveBeenCalled();
  },
};

/** Without `onEditTitle` there is no edit button. */
export const NoEditButton: Story = {
  args: { onEditTitle: undefined },
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: /Edit title/ })).toBeNull();
  },
};

/** Without `onOpen` the title is plain text. */
export const NotOpenable: Story = {
  args: { onOpen: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('button', { name: /^Part 1:/ })).toBeNull();
  },
};

/**
 * Together, rows share their columns: whatever the status or the points, each column starts at the same place in every row, and the
 * status tags are right-aligned in a column only as wide as the widest.
 */
export const Aligned: Story = {
  render: (args) => (
    <div className="w-[72rem]">
      <MultipartRowGroup>
        <MultipartRow {...args} number={1} title="Some Parent Title Here (1/3)" customStatus="Ready for Deploy" />
        <MultipartRow {...args} number={2} title="Some Parent Title Here (2/3)" customStatus={undefined} status="Completed" capacityPoints={5} />
        <MultipartRow {...args} number={3} title="Some Parent Title Here (3/3)" customStatus={undefined} status="Accepted" dueDate="2025-10-01" />
      </MultipartRowGroup>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const left = (el: HTMLElement) => Math.round(el.getBoundingClientRect().left);
    /* "Due Date:" starts in the same column in every row, whatever the points before it... */
    await expect(new Set(c.getAllByText('Due Date:').map(left)).size).toBe(1);
    /* ...and the status tags end at the same edge, whatever their width (they are right-aligned in their column). */
    const right = (el: HTMLElement) => Math.round(el.getBoundingClientRect().right);
    const tags = ['Ready for Deploy', 'Completed', 'Accepted'].map((t) => c.getByText(t));
    await expect(new Set(tags.map(right)).size).toBe(1);
  },
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = { globals: { theme: 'dark' } };
