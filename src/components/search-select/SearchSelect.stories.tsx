import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import {
  SearchSelect,
  type SearchSelectDisplay,
  type SearchSelectOption,
  type SearchSelectProps,
  type SearchSelectSingleProps,
} from './SearchSelect';
import { Field } from '../field';
import { Icon } from '../../atoms/icon';
import { SegmentedControl } from '../../atoms/segmented-control';

const PEOPLE: SearchSelectOption[] = [
  { value: 'unassigned', label: 'Unassigned', unassigned: true },
  { value: 'adam', label: 'Adam' },
  { value: 'adrian', label: 'Adrian Cruz' },
  { value: 'amy', label: 'Amy Lee' },
  { value: 'carl', label: 'Carl Baker' },
  { value: 'liam', label: 'Liam Carter' },
  { value: 'maya', label: 'Maya Bennett' },
];

const TAGS: SearchSelectOption[] = [
  { value: 'bug', label: 'Bug', group: 'Global (Cross-Domain)' },
  { value: 'feature', label: 'New Feature', group: 'Global (Cross-Domain)' },
  { value: 'improvement', label: 'Improvement', group: 'Global (Cross-Domain)' },
  { value: 'development', label: 'Development', group: 'Domain-Specific (In-Domain)' },
  { value: 'vcp', label: 'VCP & Besa', group: 'Domain-Specific (In-Domain)' },
  { value: 'ops', label: 'Operations', group: 'Domain-Specific (In-Domain)' },
];

/* The AV's Tags field (AV VCP-14316): the Super Admin's categories, then the domain's own tags. */
const CATEGORY_AND_DOMAIN_TAGS: SearchSelectOption[] = [
  { value: 'bug', label: 'Bug', group: 'Category · pick one' },
  { value: 'improvement', label: 'Improvement', group: 'Category · pick one' },
  { value: 'feature', label: 'New Feature', group: 'Category · pick one' },
  { value: 'governance', label: 'Governance', group: 'Domain Tags · optional' },
  { value: 'hr', label: 'HR', group: 'Domain Tags · optional' },
  { value: 'finance', label: 'Finance', group: 'Domain Tags · optional' },
];

const TYPES: SearchSelectOption[] = [
  { value: 'bug', label: 'Bug', tone: 'critical' },
  { value: 'feature', label: 'New Feature', tone: 'success' },
  { value: 'improvement', label: 'Improvement', tone: 'info' },
  { value: 'chore', label: 'Chore', tone: 'neutral' },
];

const CHANNELS: SearchSelectOption[] = [
  { value: 'chat', label: 'Chat', icon: 'chat-dots' },
  { value: 'announce', label: 'Announcement', icon: 'megaphone' },
  { value: 'notify', label: 'Notification', icon: 'bell' },
];

/* Handoff Flows' Assign to (Figma 2348:4825): the last three can't be picked, and say why. */
const DOMAINS: SearchSelectOption[] = [
  ...['Product', 'Sales', 'Content', 'Governance', 'Partners'].map((d) => ({ value: d, label: d })),
  { value: 'Development', label: 'Development (its next step)', disabled: true },
  { value: 'Quality Assurance', label: 'Quality Assurance (Handoff Flows is off)', disabled: true },
  { value: 'Marketing', label: 'Marketing (inactive)', disabled: true },
];

const STATUSES = ['Pending', 'Accepted', 'In progress', 'Design Review', 'Review', 'Rejected', 'Backlog'];

/* The real props are a single-or-multiple union, which Storybook's `Meta` cannot take
   as args (it reads the union as `never`). The stories use this flat shape. */
type StoryProps = Omit<
  SearchSelectSingleProps,
  'multiple' | 'value' | 'onChange' | 'display' | 'onePerGroup' | 'selectAll' | 'confirm' | 'applyLabel' | 'clearLabel'
> & {
  multiple?: boolean;
  onePerGroup?: boolean;
  value?: string | readonly string[];
  onChange?: (value: never) => void;
  display?: SearchSelectDisplay;
  selectAll?: boolean | string;
  confirm?: boolean;
};

const meta = {
  title: 'Components/Forms/SearchSelect',
  component: SearchSelect as unknown as React.ComponentType<StoryProps>,
  parameters: {
    docs: {
      description: {
        component:
          'The dropdown for picking from a list too long or too rich for the native `Select`: ' +
          'people, tags, statuses. One field that shows the value, one panel with an optional ' +
          'search box over the rows. One pick or several (`multiple`); groups, avatars, tags in ' +
          'the field and an Apply footer are options. Search lives in the panel, never in the ' +
          'field — see the Decisions in the docs before changing that.',
      },
    },
  },
  args: { options: PEOPLE, placeholder: 'Select user', searchPlaceholder: 'Search by name', onChange: fn() },
  argTypes: {
    multiple: { control: 'boolean' },
    searchable: { control: 'boolean' },
    rows: { control: 'inline-radio', options: ['text', 'avatar', 'icon', 'tag'] },
    display: { control: 'inline-radio', options: ['summary', 'tags'] },
    confirm: { control: 'boolean' },
    disabled: { control: 'boolean' },
    invalid: { control: 'boolean' },
  },
  /* Room under the field for the panel, at the width a field usually gets. A story that needs
     more says so with `parameters.frame`: `wide` for a wider column, `none` for its own layout
     (a story's own `decorators` add to this one, they cannot replace it). */
  decorators: [
    (Story, { parameters }) =>
      parameters.frame === 'none' ? (
        <Story />
      ) : (
        <div className={parameters.frame === 'wide' ? 'h-96 w-96' : 'h-96 w-60'}>
          <Story />
        </div>
      ),
  ],
} satisfies Meta<StoryProps>;

export default meta;
type Story = StoryObj<typeof meta>;

/* Stories tagged `!dev !autodocs` (with Chromatic snapshots off) are interaction tests: they run
   with the suite but stay out of the sidebar, the docs page and Chromatic, so the sidebar shows the
   handful that document the component. The tags are written out in each story because Storybook
   reads them statically, so a shared constant would not be seen. */

/** The page owns the value; the story stands in for it. */
function Controlled(props: StoryProps) {
  const [value, setValue] = React.useState<string | readonly string[]>(
    props.value ?? (props.multiple ? [] : ''),
  );
  return (
    <SearchSelect
      {...({
        ...props,
        value,
        onChange: (next: string | string[]) => {
          setValue(next);
          (props.onChange as ((v: string | string[]) => void) | undefined)?.(next);
        },
      } as unknown as SearchSelectProps)}
    />
  );
}

/**
 * `rows` says what a row looks like, from four presets: `text` (the default, plain labels),
 * `avatar` (people, above), `icon` (a glyph and text) and `tag` (each row drawn as a `Tag`).
 * Presets only change the row's content; the checkbox or check, the states and the keyboard
 * are the same in all of them.
 */
export const IconRows: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: CHANNELS, rows: 'icon', searchable: false, placeholder: 'Select channel' },
  render: (args) => <Controlled {...args} aria-label="Channel" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Channel' }));
    /* The icon is decoration: the row is still named by its label alone. */
    await expect(canvas.getByRole('option', { name: 'Announcement' })).toBeVisible();
    await expect(canvas.getAllByRole('option')).toHaveLength(3);
  },
};

/** `rows="tag"`: each row is a `Tag` in its option's `tone`, and the tags in the field wear it too. */
export const TagRows: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: TYPES, rows: 'tag', multiple: true, display: 'tags', searchable: false, placeholder: 'Select types' },
  render: (args) => <Controlled {...args} aria-label="Types" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Types' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Bug' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(['bug']);
    await expect(canvas.getByRole('button', { name: 'Remove Bug' })).toBeVisible();
  },
};

/**
 * `renderOption` draws a row's content when no preset fits — here a name with a second line.
 * The checkbox, the states, the keyboard and the ARIA stay the component's, so keep it to
 * content: no buttons or links in there.
 */
export const CustomRows: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    options: [
      { value: 'eve', label: 'Eve Kestrel' },
      { value: 'marvin', label: 'Marvin Ode' },
    ],
    searchable: false,
    placeholder: 'Select owner',
    renderOption: (option: SearchSelectOption, state: { selected: boolean }) => (
      <span className="flex min-w-0 flex-col leading-tight">
        <span className="truncate">{option.label}</span>
        <span className="truncate text-caption-md-regular text-text-tertiary">
          {state.selected ? 'Current owner' : `${option.label.split(' ')[0]?.toLowerCase()}@example.com`}
        </span>
      </span>
    ),
  },
  render: (args) => <Controlled {...args} aria-label="Owner" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Owner' }));
    await userEvent.click(canvas.getByRole('option', { name: /Eve Kestrel/ }));
    await expect(canvas.getByRole('combobox', { name: 'Owner Eve Kestrel' })).toHaveTextContent('Eve Kestrel');
  },
};

/** One person: open, search, pick. The field then says who, and the picked row carries a check. */
export const Single: Story = {
  args: { rows: 'avatar' },
  render: (args) => <Controlled {...args} aria-label="Assignee" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Assignee' });
    await expect(trigger).toHaveTextContent('Select user');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    /* With search, focus moves into the search box, ready to type. */
    const search = canvas.getByRole('combobox', { name: 'Search by name' });
    await expect(search).toHaveFocus();
    await expect(canvas.getAllByRole('option')).toHaveLength(7);

    /* `fireEvent.change`, not typed keys: it reaches React's onChange the same way in every runner. */
    fireEvent.change(search, { target: { value: 'ca' } });
    /* The list re-renders a beat after the keystrokes. */
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(2));
    await expect(canvas.getByRole('option', { name: 'Carl Baker' })).toBeVisible();

    await userEvent.click(canvas.getByRole('option', { name: 'Liam Carter' }));
    await expect(args.onChange).toHaveBeenLastCalledWith('liam');
    await expect(trigger).toHaveTextContent('Liam Carter');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveFocus();
  },
};

/**
 * `clearable`: with a person picked, a ✕ before the caret empties the field and gives focus back to it, as Figma's
 * Manage filters draw it ("Filter by Assignee and Clear", `940:171256`). `FilterBar` turns it on for its one-person
 * fields. Nothing picked, no ✕.
 */
export const Clearable: Story = {
  args: { rows: 'avatar', clearable: true },
  render: (args) => <Controlled {...args} aria-label="Assignee" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Assignee' });
    await expect(canvas.queryByRole('button', { name: 'Clear Assignee' })).toBeNull();
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByRole('option', { name: 'Carl Baker' }));
    await expect(trigger).toHaveTextContent('Carl Baker');
    const clear = canvas.getByRole('button', { name: 'Clear Assignee' });
    await userEvent.click(clear);
    await expect(args.onChange).toHaveBeenLastCalledWith('');
    await expect(trigger).toHaveTextContent('Select user');
    /* The ✕ has gone, so focus is back on the field, not dropped. */
    await expect(trigger).toHaveFocus();
    await expect(canvas.queryByRole('button', { name: 'Clear Assignee' })).toBeNull();
  },
};

/**
 * `emphasis="regular"` is for a **filter**: the chosen value reads regular, so a row of filters sits quietly. The default
 * (`medium`) is what a chosen value in a form reads as. The placeholder is regular either way.
 */
/** In a `Field` (a `<label for>`) the ✕ takes its name from the label: "Clear Assignee". */
export const ClearableInAField: Story = {
  render: () => {
    const [value, setValue] = React.useState('carl');
    return (
      <Field label="Assignee" htmlFor="clear-in-field">
        <SearchSelect id="clear-in-field" rows="avatar" clearable options={PEOPLE} value={value} onChange={setValue} />
      </Field>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Clear Assignee' }));
    await expect(canvas.getByRole('button', { name: 'Assignee' })).toHaveFocus();
  },
};

export const RegularForFilters: Story = {
  render: () => {
    const options = [
      { value: 'open', label: 'Open' },
      { value: 'closed', label: 'Closed' },
    ];
    return (
      <div className="flex w-56 flex-col gap-3">
        <SearchSelect aria-label="Form field" searchable={false} options={options} value="open" />
        <SearchSelect aria-label="Filter" searchable={false} emphasis="regular" options={options} value="open" />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* The trigger's name is its label and the chosen value: "Form field Open". */
    const weight = (name: string) =>
      Number(getComputedStyle(canvas.getByRole('combobox', { name: new RegExp(`^${name}`) })).fontWeight);
    await expect(weight('Form field')).toBe(500);
    await expect(weight('Filter')).toBe(400);
  },
};

/**
 * `valueGlyph`: the picked value's own glyph before it, drawn by the caller, so the field shows what its row showed.
 * `DetailCard`'s Type and Urgency fields pass the type's and the urgency's glyph (with `renderOption` for the rows).
 * Decorative: the field is still named by its label and value.
 */
export const ValueGlyph: Story = {
  render: () => {
    const GLYPH: Record<string, React.ReactNode> = {
      Low: <Icon name="caret-double-down" size="sm" aria-hidden="true" className="shrink-0 text-accent-success-outline-content-default" />,
      High: <Icon name="caret-double-up" size="sm" aria-hidden="true" className="shrink-0 text-accent-warning-outline-content-default" />,
    };
    return (
      <div className="w-76">
        <SearchSelect
          aria-label="Urgency"
          searchable={false}
          fullWidth
          options={['Low', 'High']}
          renderOption={(o) => (
            <>
              {GLYPH[o.value]}
              {o.label}
            </>
          )}
          valueGlyph={(v) => GLYPH[v]}
          value="High"
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const field = canvasElement.querySelector('button[aria-haspopup="listbox"]') as HTMLElement;
    await expect(field).toHaveAccessibleName(/^Urgency/);
    await expect(field).toHaveTextContent('High');
    await expect(field.querySelector('svg.text-accent-warning-outline-content-default')).toHaveAttribute('aria-hidden', 'true');
  },
};

/**
 * `leadingIcon`: a glyph before the value. The Kanban Board's cycle field (Figma K1) carries the calendar; the field is
 * still named by its label and value, never the glyph.
 */
export const LeadingIcon: Story = {
  render: () => (
    /* 304, as the Kanban Board gives it: the code and both dates fit. */
    <div className="w-76">
      <SearchSelect
        aria-label="Cycle"
        edge="neutral"
        emphasis="regular"
        leadingIcon="calendar-dots"
        searchPlaceholder="Search cycles"
        fullWidth
        options={[
          { value: 'c46', label: 'C46 (27/11/2026 - 10/12/2026)' },
          { value: 'c47', label: 'C47 (11/12/2026 - 24/12/2026)' },
        ]}
        value="c46"
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const field = canvasElement.querySelector('button[aria-haspopup="listbox"]') as HTMLElement;
    await expect(field).toHaveAccessibleName(/^Cycle/);
    await expect(field).toHaveTextContent('C46 (27/11/2026 - 10/12/2026)');
    /* At 304 nothing is cut. */
    const text = field.querySelector('.truncate') as HTMLElement;
    await expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
    /* The glyph is drawn, not read. */
    await expect(field.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  },
};

/** The search box is the combobox: arrows move, Enter picks, Escape closes and returns focus. */
export const Keyboard: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { rows: 'avatar' },
  render: (args) => <Controlled {...args} aria-label="Assignee" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Assignee' });
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    const search = canvas.getByRole('combobox', { name: 'Search by name' });
    await expect(search).toHaveFocus();

    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect(search).toHaveAttribute('aria-activedescendant', expect.stringMatching(/opt-2$/));
    await userEvent.keyboard('{Enter}');
    await expect(args.onChange).toHaveBeenLastCalledWith('adrian');
    await expect(trigger).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveFocus();
    await expect(trigger).toHaveTextContent('Adrian Cruz');
  },
};

/** The Unassigned row is a person glyph, not an avatar, and is a choice like any other. */
export const Unassigned: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { rows: 'avatar', value: 'unassigned' },
  render: (args) => <Controlled {...args} aria-label="Assignee" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: 'Assignee Unassigned' })).toHaveTextContent('Unassigned');
    await userEvent.click(canvas.getByRole('button', { name: 'Assignee Unassigned' }));
    await expect(canvas.getByRole('option', { name: 'Unassigned' })).toHaveAttribute('aria-selected', 'true');
  },
};

/**
 * `multiple`: a pick toggles and the panel stays open; each row leads with a checkbox. The field
 * says who, or how many.
 */
export const Multiple: Story = {
  args: { multiple: true, rows: 'avatar' },
  render: (args) => <Controlled {...args} aria-label="Watchers" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Watchers' });
    await userEvent.click(trigger);
    await expect(canvas.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');

    await userEvent.click(canvas.getByRole('option', { name: 'Amy Lee' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(['amy']);
    /* Still open, and the field names the one pick. */
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(trigger).toHaveTextContent('Amy Lee');
    await expect(canvas.getByRole('option', { name: 'Amy Lee' })).toHaveAttribute('aria-selected', 'true');

    await userEvent.click(canvas.getByRole('option', { name: 'Liam Carter' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(['amy', 'liam']);
    await expect(trigger).toHaveTextContent('2 selected');

    /* A second click takes a pick back out. */
    await userEvent.click(canvas.getByRole('option', { name: 'Amy Lee' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(['liam']);
    await expect(trigger).toHaveTextContent('Liam Carter');
  },
};

/**
 * `selectAll` leads the rows with "Select all", set off by a rule (Handoff Flows' Assign to, decided 8 Dec 2026). It
 * ticks every option that can be picked, or clears them once all are, and its box is mixed while some are. A disabled
 * option keeps its state. It is the first stop for the arrow keys, and hides while a search is typed.
 */
export const SelectAll: Story = {
  args: { options: DOMAINS, multiple: true, display: 'tags', selectAll: true, searchable: false, placeholder: 'Choose domains' },
  parameters: { frame: 'wide' },
  render: (args) => <Controlled {...args} aria-label="Assign to" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('combobox', { name: 'Assign to' });
    await userEvent.click(trigger);
    const all = canvas.getByRole('option', { name: 'Select all' });
    await expect(all).toHaveAttribute('aria-selected', 'false');
    await expect(all.querySelector('svg')).toBeNull();

    /* One picked: mixed, a dash in a filled box. */
    await userEvent.click(canvas.getByRole('option', { name: 'Product' }));
    await expect(all).toHaveAttribute('aria-selected', 'false');
    await expect(all.querySelector('svg path')).toHaveAttribute('d', 'M3 6h6');

    /* Select all ticks the rest, never the disabled ones. */
    await userEvent.click(all);
    await expect(args.onChange).toHaveBeenLastCalledWith(['Product', 'Sales', 'Content', 'Governance', 'Partners']);
    await expect(all).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('option', { name: 'Marketing (inactive)' })).toHaveAttribute('aria-selected', 'false');
    await expect(canvas.getByText('All 5 selected')).toBeInTheDocument();

    /* Again, it clears them. */
    await userEvent.click(all);
    await expect(args.onChange).toHaveBeenLastCalledWith([]);
    await expect(canvas.getByText('None selected')).toBeInTheDocument();

    /* By keyboard: it is the first stop. */
    await userEvent.keyboard('{End}{Home}');
    await expect(trigger).toHaveAttribute('aria-activedescendant', all.id);
    await userEvent.keyboard(' ');
    await expect(args.onChange).toHaveBeenLastCalledWith(['Product', 'Sales', 'Content', 'Governance', 'Partners']);
  },
};

/** With search, Select all hides while a query is typed: it is all or nothing, never "all of these matches". */
export const SelectAllHidesWhileSearching: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: DOMAINS, multiple: true, selectAll: true, placeholder: 'Choose domains', searchPlaceholder: 'Search domains' },
  render: (args) => <Controlled {...args} aria-label="Assign to" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Assign to' }));
    await expect(canvas.getByRole('option', { name: 'Select all' })).toBeInTheDocument();
    fireEvent.change(canvas.getByRole('combobox', { name: 'Search domains' }), { target: { value: 'pro' } });
    await waitFor(() => expect(canvas.queryByRole('option', { name: 'Select all' })).toBeNull());
    await expect(canvas.getAllByRole('option')).toHaveLength(1);
  },
};

/**
 * Select all stays on top while the rows scroll under it, and the list is taller by its row, so part of the next row
 * always shows that there is more (decided 8 Dec 2026: the rows that can't be picked had sat out of sight). The arrow
 * keys never leave their row under it.
 */
export const SelectAllStaysInReach: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: DOMAINS, multiple: true, display: 'tags', selectAll: true, searchable: false, placeholder: 'Choose domains' },
  render: (args) => <Controlled {...args} aria-label="Assign to" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('combobox', { name: 'Assign to' });
    await userEvent.click(trigger);
    const list = canvas.getByRole('listbox');
    const all = canvas.getByRole('option', { name: 'Select all' });
    const box = (el: HTMLElement) => el.getBoundingClientRect();

    /* Part of the row after the 6th shows, so the list says it goes on. */
    const next = canvas.getByRole('option', { name: 'Quality Assurance (Handoff Flows is off)' });
    await expect(box(next).top).toBeLessThan(box(list).bottom - 8);
    await expect(box(next).bottom).toBeGreaterThan(box(list).bottom);

    /* Scrolled to the end, Select all is still on top. */
    list.scrollTop = list.scrollHeight;
    await waitFor(() => expect(Math.abs(box(all).top - box(list).top)).toBeLessThan(2));
    await expect(box(canvas.getByRole('option', { name: 'Marketing (inactive)' })).bottom).toBeLessThanOrEqual(box(list).bottom + 1);

    /* The arrow keys' row comes out from under it: from Select all, down to Product, which had scrolled away. */
    await expect(trigger).toHaveAttribute('aria-activedescendant', all.id);
    await userEvent.keyboard('{ArrowDown}');
    const product = canvas.getByRole('option', { name: 'Product' });
    await expect(trigger).toHaveAttribute('aria-activedescendant', product.id);
    await waitFor(() => expect(box(product).top).toBeGreaterThanOrEqual(box(all).bottom));
  },
};

/**
 * Figma's Tags filter: grouped rows, search in the panel, and the picks as removable tags in the
 * field.
 */
export const Tags: Story = {
  args: { options: TAGS, multiple: true, display: 'tags', placeholder: 'Select tags', searchPlaceholder: 'Search tags' },
  render: (args) => <Controlled {...args} aria-label="Tags" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Tags' }));
    await expect(canvas.getByRole('group', { name: 'Global (Cross-Domain)' })).toBeVisible();
    await expect(canvas.getByRole('group', { name: 'Domain-Specific (In-Domain)' })).toBeVisible();

    /* Search narrows across the groups and drops headings with no rows left. */
    await expect(canvas.getByRole('combobox', { name: 'Search tags' })).toHaveFocus();
    fireEvent.change(canvas.getByRole('combobox', { name: 'Search tags' }), { target: { value: 'dev' } });
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(1));
    await expect(canvas.queryByRole('group', { name: 'Global (Cross-Domain)' })).toBeNull();
    await userEvent.click(canvas.getByRole('option', { name: 'Development' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(['development']);

    /* The pick is a tag with its own ✕, beside the trigger. */
    await expect(canvas.getByRole('button', { name: 'Remove Development' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Development' }));
    await expect(args.onChange).toHaveBeenLastCalledWith([]);
    await expect(canvas.queryByRole('button', { name: 'Remove Development' })).toBeNull();
  },
};

/**
 * `onePerGroup`: one pick in each group, as the AV's Tags field has it (AV VCP-14316, decided 8 Dec 2026). No checkboxes: each
 * group's pick is the highlighted row. A pick replaces the one before it in its group and closes the panel, focus back on the
 * field, so the field shows what was added; open it again (and search, if you like) for the next. The picks keep the rows' order.
 */
export const OnePerGroup: Story = {
  args: {
    options: CATEGORY_AND_DOMAIN_TAGS,
    multiple: true,
    onePerGroup: true,
    display: 'tags',
    placeholder: 'Select tags',
    searchPlaceholder: 'Search tags',
  },
  render: (args) => <Controlled {...args} aria-label="Tags" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = () => canvas.getByRole('button', { name: /^Tags/ });
    const open = async () => {
      await userEvent.click(trigger());
      await expect(canvas.getByRole('listbox')).toBeVisible();
    };
    /* A domain tag first: the pick closes the panel, focus is back on the field, and the tag shows. */
    await open();
    await expect(canvas.getByRole('group', { name: 'Category · pick one' })).toBeVisible();
    /* No checkboxes: the row is the pick. */
    await expect(canvas.getByRole('option', { name: 'Bug' }).querySelector('[aria-hidden="true"]')).toBeNull();
    await userEvent.click(canvas.getByRole('option', { name: 'Governance' }));
    await expect(canvas.queryByRole('listbox')).toBeNull();
    await expect(trigger()).toHaveFocus();
    await expect(args.onChange).toHaveBeenLastCalledWith(['governance']);
    /* Then a category: it takes its place before the domain tag, in the rows' order. */
    await open();
    await userEvent.click(canvas.getByRole('option', { name: 'Bug' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(['bug', 'governance']);
    /* A second category replaces the first; the picked row is highlighted. */
    await open();
    await expect(canvas.getByRole('option', { name: 'Bug' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(canvas.getByRole('option', { name: 'Improvement' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(['improvement', 'governance']);
    /* The highlighted row again changes nothing. */
    await open();
    await userEvent.click(canvas.getByRole('option', { name: 'Improvement' }));
    await expect(args.onChange).toHaveBeenCalledTimes(3);
    /* A pick goes by its tag's ✕. */
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Improvement' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(['governance']);
  },
};

/**
 * Tags stay on one line: the ones that fit show, "+N" stands for the rest. "+N" opens the field out
 * so every tag shows and can be removed where it stands; "Show less" (or a click away, Escape, or
 * Tab out) folds it back.
 */
export const TagsOverflow: Story = {
  args: {
    options: TAGS,
    multiple: true,
    display: 'tags',
    value: ['bug', 'feature', 'improvement', 'development', 'vcp', 'ops'],
    placeholder: 'Select tags',
  },
  render: (args) => <Controlled {...args} aria-label="Tags" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* Collapsed: the last tag is out of sight, and "+N" says how many. */
    const more = await canvas.findByRole('button', { name: /Show \d+ more/ });
    await expect(canvas.queryByRole('button', { name: 'Remove Operations' })).toBeNull();
    await expect(more).toHaveAttribute('aria-expanded', 'false');

    /* Opened out: every tag shows with its own ✕, and there is a way back. */
    await userEvent.click(more);
    await expect(await canvas.findByRole('button', { name: 'Remove Operations' })).toBeVisible();
    const less = await canvas.findByRole('button', { name: 'Show less' });
    await expect(less).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(less);
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Remove Operations' })).toBeNull());
  },
};

/** Removing a tag leaves the field opened out, and focus moves to the neighbouring ✕. */
export const TagsRemoveKeepsExpanded: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    options: TAGS,
    multiple: true,
    display: 'tags',
    value: ['bug', 'feature', 'improvement', 'development', 'vcp', 'ops'],
  },
  render: (args) => <Controlled {...args} aria-label="Tags" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: /Show \d+ more/ }));
    await userEvent.click(await canvas.findByRole('button', { name: 'Remove Improvement' }));
    /* Still opened out, and the place is kept. */
    await expect(canvas.queryByRole('button', { name: 'Remove Improvement' })).toBeNull();
    await expect(canvas.getByRole('button', { name: 'Remove Development' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Remove Development' })).toHaveFocus();
    await expect(canvas.getByRole('button', { name: 'Show less' })).toBeVisible();
  },
};

/** A click away, or Escape, folds an opened-out field back. */
export const TagsFoldBack: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    options: TAGS,
    multiple: true,
    display: 'tags',
    value: ['bug', 'feature', 'improvement', 'development', 'vcp', 'ops'],
  },
  render: (args) => (
    <div>
      <Controlled {...args} aria-label="Tags" />
      <button type="button">Elsewhere</button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: /Show \d+ more/ }));
    await expect(await canvas.findByRole('button', { name: 'Show less' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Elsewhere' }));
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Show less' })).toBeNull());

    await userEvent.click(await canvas.findByRole('button', { name: /Show \d+ more/ }));
    await expect(await canvas.findByRole('button', { name: 'Show less' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Show less' })).toBeNull());
  },
};

/** A long label is cut with "…" and its ✕ stays inside the field. */
export const LongTag: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    options: [
      { value: 'long', label: 'A very long tag name that could never fit on a single line of this field' },
      { value: 'short', label: 'Short' },
    ],
    multiple: true,
    display: 'tags',
    value: ['long', 'short'],
  },
  render: (args) => <Controlled {...args} aria-label="Tags" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const remove = await canvas.findByRole('button', {
      name: 'Remove A very long tag name that could never fit on a single line of this field',
    });
    await expect(remove).toBeVisible();
    /* The ✕ sits inside the field's box, not cut off beyond it. */
    const field = remove.closest('[class*="rounded-md"]') as HTMLElement;
    await expect(remove.getBoundingClientRect().right).toBeLessThanOrEqual(field.getBoundingClientRect().right);
  },
};

/**
 * `shortLabel`: the row can be long while the field stays short. Search matches the full label.
 */
export const ShortLabelInField: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    options: [
      { value: 'c33', label: 'C33 (25/05/2026 - 08/06/2026)', shortLabel: 'C33' },
      { value: 'c34', label: 'C34 (09/06/2026 - 23/06/2026)', shortLabel: 'C34' },
    ],
    placeholder: 'Select cycle',
    searchPlaceholder: 'Search cycles',
  },
  render: (args) => <Controlled {...args} aria-label="Cycle" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('button', { name: /^Cycle/ });
    await userEvent.click(field);
    /* The row says everything, and search matches the dates, not just the code. */
    fireEvent.change(canvas.getByRole('combobox', { name: 'Search cycles' }), { target: { value: '09/06' } });
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(1));
    await userEvent.click(canvas.getByRole('option', { name: 'C34 (09/06/2026 - 23/06/2026)' }));
    /* The field keeps it short. */
    await expect(field).toHaveTextContent('C34');
    await expect(field).not.toHaveTextContent('09/06');
  },
};

/** A narrow field does not cut its options off: the panel grows to fit its longest row. */
export const WideOptionsInNarrowField: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    options: ['Pending', 'Design Review', 'Ready for Deploy (For Merging)'],
    multiple: true,
    searchable: false,
    placeholder: 'Select status',
  },
  decorators: [
    (Story) => (
      <div className="h-96 w-40">
        <Story />
      </div>
    ),
  ],
  render: (args) => <Controlled {...args} aria-label="Status" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'Status' });
    await userEvent.click(field);
    const row = canvas.getByRole('option', { name: 'Ready for Deploy (For Merging)' });
    const label = row.querySelector('span.truncate') as HTMLElement;
    /* The panel is wider than the 10rem field, and the longest label is not cut off. */
    const panel = row.closest('[class*="w-max"]') as HTMLElement;
    await expect(panel.getBoundingClientRect().width).toBeGreaterThan(field.getBoundingClientRect().width);
    await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
  },
};

/** A click inside the panel that lands on nothing does nothing: the panel stays open. */
export const BlankClickKeepsOpen: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: TAGS, multiple: true, placeholder: 'Select tags' },
  render: (args) => <Controlled {...args} aria-label="Tags" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Tags' });
    await userEvent.click(trigger);
    await userEvent.click(canvas.getByText('Global (Cross-Domain)'));
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByRole('combobox', { name: 'Search by name' })).toHaveFocus();
  },
};

/**
 * Figma's status menu: no search for seven rows, a summary in the field, and ticks that are a
 * draft until Apply. Clear all empties the draft; Escape throws it away.
 */
export const StatusWithApply: Story = {
  args: { options: STATUSES, multiple: true, searchable: false, confirm: true, placeholder: 'Select status' },
  render: (args) => <Controlled {...args} aria-label="Status" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    /* No search box, so the trigger is the combobox and keeps focus. */
    const field = canvas.getByRole('combobox', { name: 'Status' });
    await expect(canvas.queryByRole('combobox', { name: 'Search' })).toBeNull();

    await userEvent.click(field);
    await userEvent.click(canvas.getByRole('option', { name: 'Accepted' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Review' }));
    /* Still a draft: nothing reported, field unchanged. */
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(field).toHaveTextContent('Select status');

    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(['Accepted', 'Review']);
    await expect(field).toHaveTextContent('2 selected');
    await expect(field).toHaveAttribute('aria-expanded', 'false');

    /* Reopen, tick one more, then Escape: the draft is discarded. */
    await userEvent.click(field);
    await userEvent.click(canvas.getByRole('option', { name: 'Backlog' }));
    await userEvent.keyboard('{Escape}');
    await expect(field).toHaveTextContent('2 selected');
    await userEvent.click(field);
    await expect(canvas.getByRole('option', { name: 'Backlog' })).toHaveAttribute('aria-selected', 'false');

    /* Clear all empties the draft; Apply commits the empty list. */
    await userEvent.click(canvas.getByRole('button', { name: 'Clear all' }));
    await expect(canvas.getByRole('option', { name: 'Accepted' })).toHaveAttribute('aria-selected', 'false');
    await userEvent.click(canvas.getByRole('button', { name: 'Apply' }));
    await expect(args.onChange).toHaveBeenLastCalledWith([]);
    await expect(field).toHaveTextContent('Select status');
  },
};

/**
 * `inline`: the button is plain text with a caret, for a picker that lives inside another
 * control's bar (the Gantt chart's period bar). Only the button changes; the panel is the same.
 */
export const Inline: Story = {
  render: () => {
    const [value, setValue] = React.useState('c44');
    return (
      <div className="flex w-96 items-center justify-center rounded-sm border border-stroke-brand-medium bg-surface-brand-faint">
        <SearchSelect
          inline
          aria-label="Cycle"
          searchPlaceholder="Search cycles"
          value={value}
          onChange={setValue}
          options={[
            { value: 'c43', label: 'Cycle 43 (13/10/2026 - 26/10/2026)', shortLabel: 'Cycle 43' },
            { value: 'c44', label: 'Cycle 44 (27/10/2026 - 09/11/2026)', shortLabel: 'Cycle 44' },
            { value: 'c45', label: 'Cycle 45 (10/11/2026 - 23/11/2026)', shortLabel: 'Cycle 45' },
          ]}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: /^Cycle/ });
    await expect(button).toHaveTextContent('Cycle 44');
    await userEvent.click(button);
    await userEvent.click(await canvas.findByRole('option', { name: 'Cycle 45 (10/11/2026 - 23/11/2026)' }));
    await expect(canvas.getByRole('button', { name: /^Cycle/ })).toHaveTextContent('Cycle 45');
  },
};

/** `searchable={false}`: a short single list, keyboard on the trigger itself. */
export const SingleWithoutSearch: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: ['Low', 'Normal', 'High', 'Urgent'], searchable: false, placeholder: 'Select priority' },
  render: (args) => <Controlled {...args} aria-label="Priority" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'Priority' });
    field.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(field).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(args.onChange).toHaveBeenLastCalledWith('Normal');
    await expect(field).toHaveAttribute('aria-expanded', 'false');
    await expect(field).toHaveTextContent('Normal');
    await expect(field).toHaveFocus();
  },
};

/** No `group` on any option: a plain list, no headings. Group headings are optional. */
export const FlatList: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: ['Design', 'Frontend', 'Backend', 'QA', 'Operations'], multiple: true, searchable: false },
  render: (args) => <Controlled {...args} aria-label="Teams" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Teams' }));
    await expect(canvas.queryByRole('group')).toBeNull();
    await expect(canvas.getAllByRole('option')).toHaveLength(5);
  },
};

/** No match, or no options at all: the panel says so, and an empty list is not exposed as a listbox. */
export const NoMatches: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => <Controlled {...args} aria-label="Assignee" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Assignee' }));
    await expect(canvas.getByRole('combobox', { name: 'Search by name' })).toHaveFocus();
    fireEvent.change(canvas.getByRole('combobox', { name: 'Search by name' }), { target: { value: 'zzz' } });
    await waitFor(() => expect(canvas.queryByRole('option')).toBeNull());
    await expect(canvas.getByText('No matches')).toBeVisible();
  },
};

export const NoOptions: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: [], searchable: false, emptyText: 'No tags yet' },
  render: (args) => <Controlled {...args} aria-label="Tags" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: 'Tags' }));
    await expect(canvas.getByText('No tags yet')).toBeVisible();
    await expect(canvas.queryByRole('option')).toBeNull();
  },
};

/** Named by a `Field` label: the trigger is a button, so `htmlFor` reaches it. */
export const InAField: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { rows: 'avatar' },
  render: (args) => (
    <Field label="Assignee" helper="Who is doing the work." htmlFor="assignee">
      <Controlled {...args} id="assignee" />
    </Field>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: /Assignee/ });
    await expect(trigger).toBeVisible();
    /* The Field's helper is heard with the field (it was dropped before December 2026). */
    await expect(trigger).toHaveAccessibleDescription('Who is doing the work.');
    /* The label focuses the field, as it does a native Select, and does not open the panel. */
    await userEvent.click(canvas.getByText('Assignee'));
    await expect(trigger).toHaveFocus();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  },
};

/** A click away closes the panel. */
export const ClosesOnBlur: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => (
    <div>
      <Controlled {...args} aria-label="Assignee" />
      <button type="button">Elsewhere</button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Assignee' });
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Elsewhere' }));
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
  },
};

/**
 * The field's states, side by side: an `error` (the message under it, in the critical colour), a bare
 * `invalid`, and `disabled` with tags (which take an outline so they do not blend into the grey fill).
 */
export const States: Story = {
  args: { multiple: true, display: 'tags', options: TAGS, placeholder: 'Select tags' },
  render: (args) => (
    <div className="flex flex-col gap-6">
      <Controlled {...args} error="Choose at least one tag." aria-label="With an error" />
      <Controlled {...args} invalid aria-label="Invalid" />
      <Controlled {...args} disabled value={['bug', 'vcp']} aria-label="Disabled" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const withError = canvas.getByRole('button', { name: 'With an error' });
    await expect(canvas.getByText('Choose at least one tag.')).toBeVisible();
    await expect(withError).toHaveAttribute('aria-invalid', 'true');
    await expect(withError).toHaveAccessibleDescription('Choose at least one tag.');
    await expect(canvas.getByRole('button', { name: 'Invalid' })).toHaveAttribute('aria-invalid', 'true');

    const disabled = canvas.getByRole('button', { name: /Disabled/ });
    await expect(disabled).toBeDisabled();
    /* Disabled tags lose their ✕ and keep an outline. */
    await expect(canvas.queryByRole('button', { name: 'Remove Bug' })).toBeNull();
    const tag = Array.from(canvasElement.querySelectorAll('[data-select-tag]')).find(
      (t) => t.textContent === 'Bug',
    );
    await expect(tag).toHaveClass('border');
  },
};

/**
 * The four `rows` presets and `renderOption`, switchable. Open the field to see how each draws a row.
 * Everything but the row's content (checkbox, states, keyboard, ARIA) is the same in all of them.
 */
export const Rows: Story = {
  /* Wide enough for the five-way switcher to read in full. */
  parameters: { frame: 'wide' },
  render: function Render() {
    const [kind, setKind] = React.useState('avatar');
    const config: Record<string, StoryProps> = {
      text: { options: STATUSES, rows: 'text', searchable: false, placeholder: 'Select status' },
      avatar: { options: PEOPLE, rows: 'avatar', searchPlaceholder: 'Search by name', placeholder: 'Select user' },
      icon: { options: CHANNELS, rows: 'icon', searchable: false, placeholder: 'Select channel' },
      tag: { options: TYPES, rows: 'tag', searchable: false, placeholder: 'Select type' },
      custom: {
        options: [
          { value: 'eve', label: 'Eve Kestrel' },
          { value: 'marvin', label: 'Marvin Ode' },
        ],
        searchable: false,
        placeholder: 'Select owner',
        renderOption: (option: SearchSelectOption) => (
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate">{option.label}</span>
            <span className="truncate text-caption-md-regular text-text-tertiary">
              {`${option.label.split(' ')[0]?.toLowerCase()}@example.com`}
            </span>
          </span>
        ),
      },
    };
    return (
      <div className="flex flex-col gap-4">
        <SegmentedControl
          aria-label="Row style"
          size="sm"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'text', label: 'Text' },
            { value: 'avatar', label: 'Avatar' },
            { value: 'icon', label: 'Icon' },
            { value: 'tag', label: 'Tag' },
            { value: 'custom', label: 'Custom' },
          ]}
        />
        <Controlled key={kind} {...config[kind]!} aria-label="Rows demo" />
      </div>
    );
  },
};

/** Light and dark: the search box, avatars, checkboxes and tags hold in both. */
export const LightAndDark: Story = {
  args: { multiple: true, rows: 'avatar', value: ['amy', 'liam'] },
  parameters: { layout: 'fullscreen', frame: 'none' },
  render: (args) => (
    <div className="grid min-h-screen grid-cols-1 sm:grid-cols-2">
      <div className="bg-surface-canvas p-8">
        <Controlled {...args} aria-label="Watchers (light)" />
      </div>
      <div className="dark bg-surface-canvas p-8">
        <Controlled {...args} aria-label="Watchers (dark)" />
      </div>
    </div>
  ),
};

/**
 * `size` (`sm` is 32 tall, `md` the default 40), `fullWidth` (fills its container; off, the field
 * hugs its content) and `loading` (a spinner for the caret; the panel says "Loading…").
 */
export const SizesWidthAndLoading: Story = {
  name: 'Sizes, full width and loading',
  parameters: { frame: 'wide' },
  args: { rows: 'avatar' },
  render: (args) => (
    <div className="flex flex-col gap-4">
      {(
        [
          ['Small', { size: 'sm' }],
          ['Medium (default)', {}],
          ['Full width', { fullWidth: true }],
          ['Loading', { loading: true }],
        ] as const
      ).map(([name, props]) => (
        /* `items-start`: a column would otherwise stretch every field to its width. */
        <div key={name} className="flex flex-col items-start gap-1">
          <span className="text-caption-md-medium text-text-tertiary">{name}</span>
          <Controlled {...args} {...props} aria-label={name} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = (name: string) => canvas.getByRole('button', { name }).parentElement!;
    await expect(field('Small').getBoundingClientRect().height).toBeLessThan(
      field('Medium (default)').getBoundingClientRect().height,
    );
    /* The heights the docs promise, as `Select`'s: the trigger inside the field is sized to fit, so it never pushes the field past them (it did, to 34 and 42). */
    await expect(Math.round(field('Small').getBoundingClientRect().height)).toBe(32);
    await expect(Math.round(field('Medium (default)').getBoundingClientRect().height)).toBe(40);
    await expect(field('Full width').getBoundingClientRect().width).toBeGreaterThan(
      field('Medium (default)').getBoundingClientRect().width,
    );
    await expect(canvasElement.querySelectorAll('[aria-busy="true"]')).toHaveLength(1);
  },
};

/** `compact` is 36 tall, between small and medium: a toolbar's field beside a small Button (36). */
export const Compact: Story = {
  render: (args) => (
    <div className="flex flex-col items-start gap-3">
      <Controlled {...args} size="compact" aria-label="Compact" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const field = within(canvasElement).getByRole('button', { name: /Compact/ }).parentElement!;
    await expect(Math.round(field.getBoundingClientRect().height)).toBe(36);
  },
};

/** The search matches every word you type, in any order: "Aug 2026" finds "C37 (Jul 20, 2026 - Aug 03, 2026)". One word is a plain contains. */
export const SearchMatchesEveryWord: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => (
    <Controlled
      {...args}
      aria-label="Cycle"
      options={[
        { value: 'C36', label: 'C36 (Jul 06, 2026 - Jul 20, 2026)' },
        { value: 'C37', label: 'C37 (Jul 20, 2026 - Aug 03, 2026)' },
        { value: 'C38', label: 'C38 (Aug 03, 2026 - Aug 17, 2026)' },
        { value: 'C39', label: 'C39 (Aug 17, 2026 - Aug 31, 2026)' },
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /Cycle/ }));
    const search = await within(document.body).findByRole('combobox', { name: /search/i });
    await userEvent.type(search, 'Aug 2026');
    await waitFor(() => expect(within(document.body).getAllByRole('option')).toHaveLength(3));
    await userEvent.clear(search);
    await userEvent.type(search, '2026 aug');
    await waitFor(() => expect(within(document.body).getAllByRole('option')).toHaveLength(3));
    await userEvent.clear(search);
    await userEvent.type(search, 'C39');
    await waitFor(() => expect(within(document.body).getAllByRole('option')).toHaveLength(1));
  },
};

/* ---- Review fixes: each of these was a bug found by the reviewer. ---- */

/** The picked value is part of the trigger's name, so a screen reader hears it: "Assignee Amy Lee". */
export const ValueIsAnnounced: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => (
    <Field label="Assignee" htmlFor="assignee-named">
      <Controlled {...args} id="assignee-named" />
    </Field>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Assignee' }));
    await userEvent.click(canvas.getByRole('option', { name: 'Amy Lee' }));
    await expect(canvas.getByRole('button', { name: 'Assignee Amy Lee' })).toBeVisible();
  },
};

/** A click with no mouse behind it (`detail` 0: a screen reader, voice control, `element.click()`) opens and closes. */
export const ClickWithoutAMouse: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => <Controlled {...args} aria-label="Assignee" />,
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Assignee' });
    trigger.click();
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'));
    trigger.click();
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
  },
};

/** With Clear all / Apply, Tab walks into them and the panel stays open, with the draft. */
export const TabReachesApply: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: STATUSES, multiple: true, searchable: false, confirm: true, placeholder: 'Select status' },
  render: (args) => <Controlled {...args} aria-label="Status" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'Status' });
    await userEvent.click(field);
    await userEvent.click(canvas.getByRole('option', { name: 'Accepted' }));
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Clear all' })).toHaveFocus();
    await expect(field).toHaveAttribute('aria-expanded', 'true');
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Apply' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onChange).toHaveBeenLastCalledWith(['Accepted']);
  },
};

/** **Flow:** Escape on Apply closes the panel, puts focus back on the field and discards the draft. */
export const EscapeFromApply: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { options: STATUSES, multiple: true, searchable: false, confirm: true, placeholder: 'Select status' },
  render: (args) => <Controlled {...args} aria-label="Status" />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole('combobox', { name: 'Status' });
    await userEvent.click(field);
    await userEvent.click(canvas.getByRole('option', { name: 'Accepted' }));
    canvas.getByRole('button', { name: 'Apply' }).focus();
    await userEvent.keyboard('{Escape}');
    await expect(field).toHaveAttribute('aria-expanded', 'false');
    await expect(field).toHaveFocus();
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.click(field);
    await expect(canvas.getByRole('option', { name: 'Accepted' })).toHaveAttribute('aria-selected', 'false');
  },
};

/** A quote in a label does not crash the field: removing a tag still hands focus to the next ✕. */
export const QuoteInALabel: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    options: [
      { value: 'a', label: 'Plain' },
      { value: 'b', label: '12" screen' },
      { value: 'c', label: 'Say "hi"' },
    ],
    multiple: true,
    display: 'tags',
    value: ['a', 'b', 'c'],
  },
  render: (args) => <Controlled {...args} aria-label="Items" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Plain' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Remove 12" screen' })).toHaveFocus());
    await userEvent.click(canvas.getByRole('button', { name: 'Remove 12" screen' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Remove Say "hi"' })).toHaveFocus());
  },
};

/** Groups interleaved in `options` are drawn regrouped; the arrows follow what is drawn. */
export const ArrowsFollowTheGroups: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    options: [
      { value: 'a1', label: 'A1', group: 'A' },
      { value: 'b1', label: 'B1', group: 'B' },
      { value: 'a2', label: 'A2', group: 'A' },
      { value: 'none', label: 'None' },
    ],
  },
  render: (args) => <Controlled {...args} aria-label="Group" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Group' }));
    const search = canvas.getByRole('combobox', { name: 'Search by name' });
    const active = () => document.getElementById(search.getAttribute('aria-activedescendant') ?? '')?.textContent;
    await expect(active()).toBe('None');
    const seen: Array<string | null | undefined> = [];
    for (let i = 0; i < 3; i++) {
      await userEvent.keyboard('{ArrowDown}');
      seen.push(active());
    }
    /* Drawn: None, A1, A2, B1. */
    await expect(seen).toEqual(['A1', 'A2', 'B1']);
  },
};

/** Past the sixth row the active row is scrolled into view; so is a far-down pick when the panel opens. */
export const ActiveRowScrollsIntoView: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    options: Array.from({ length: 30 }, (_, i) => ({ value: `o${i}`, label: `Option ${i + 1}` })),
    value: 'o24',
  },
  render: (args) => <Controlled {...args} aria-label="Many" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const inView = (row: HTMLElement) => {
      const list = row.closest('[role="listbox"]')!.getBoundingClientRect();
      const box = row.getBoundingClientRect();
      return box.top >= list.top - 1 && box.bottom <= list.bottom + 1;
    };
    await userEvent.click(canvas.getByRole('button', { name: /^Many/ }));
    await waitFor(() => expect(inView(canvas.getByRole('option', { name: 'Option 25' }))).toBe(true));
    for (let i = 0; i < 8; i++) await userEvent.keyboard('{ArrowDown}');
    const search = canvas.getByRole('combobox', { name: 'Search by name' });
    const active = document.getElementById(search.getAttribute('aria-activedescendant') ?? '')!;
    await expect(inView(active)).toBe(true);
  },
};

/** `loading`: busy, a spinner for the caret, and the panel says so instead of showing rows. */
export const Loading: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { loading: true, size: 'sm', fullWidth: true },
  render: (args) => <Controlled {...args} aria-label="Assignee" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Assignee' }));
    await expect(canvas.getByText('Loading…')).toBeVisible();
    await expect(canvas.queryByRole('option')).toBeNull();
    await expect(canvasElement.querySelector('[aria-busy="true"]')).not.toBeNull();
  },
};

/** `onSearch`: the page gets the text and passes what matches; the component does not filter. */
export const ServerSearch: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  render: (args) => {
    const [shown, setShown] = React.useState<SearchSelectOption[]>(PEOPLE.slice(0, 2));
    return (
      <Controlled
        {...args}
        aria-label="Assignee"
        options={shown}
        onSearch={(query) => {
          args.onSearch?.(query);
          setShown(query ? PEOPLE.filter((o) => o.value.startsWith('c')) : PEOPLE.slice(0, 2));
        }}
      />
    );
  },
  args: { onSearch: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Assignee' }));
    await expect(args.onSearch).toHaveBeenLastCalledWith('');
    await expect(canvas.getAllByRole('option')).toHaveLength(2);
    /* "zz" matches nothing by label, but the page decides what matches: the component shows its answer. */
    fireEvent.change(canvas.getByRole('combobox', { name: 'Search by name' }), { target: { value: 'zz' } });
    await waitFor(() => expect(args.onSearch).toHaveBeenLastCalledWith('zz'));
    await waitFor(() => expect(canvas.getByRole('option', { name: 'Carl Baker' })).toBeVisible());
    /* Picked, then the search resets to two others: the field still says who, not "carl". */
    await userEvent.click(canvas.getByRole('option', { name: 'Carl Baker' }));
    const trigger = canvas.getByRole('button', { name: /Assignee/ });
    await expect(trigger).toHaveTextContent('Carl Baker');
    await userEvent.click(trigger);
    await waitFor(() => expect(canvas.queryByRole('option', { name: 'Carl Baker' })).toBeNull());
    await expect(trigger).toHaveTextContent('Carl Baker');
  },
};

/** `collapsibleGroups`: each heading is a button with a caret; folded groups leave the list and the keys. */
export const CollapsibleGroups: Story = {
  args: {
    'aria-label': 'Person',
    collapsibleGroups: true,
    defaultCollapsedGroups: ['Away'],
    options: [
      { value: 'a', label: 'Amy Lee', group: 'Here' },
      { value: 'b', label: 'Bo Tran', group: 'Here' },
      { value: 'c', label: 'Cy Park', group: 'Away' },
    ],
  },
  decorators: [(Story) => <div className="h-72 w-72"><Story /></div>],
};

/** `warning`: the pick is allowed but worth a second look — an amber border and message. */
export const Warning: Story = {
  args: {
    'aria-label': 'Person',
    value: 'a',
    options: ['a', 'b'].map((value) => ({ value, label: `Person ${value}` })),
    warning: 'This person is busy during the selected dates, but can still be assigned.',
  },
  decorators: [(Story) => <div className="h-40 w-72"><Story /></div>],
};

/**
 * **Flow:** a field at the foot of the screen. With no room below, the list opens above the field, and
 * all of it shows. (It always opened below, off the screen, until November 2026.)
 */
export const OpensAboveNearTheBottom: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true }, controls: { disable: true } },
  args: { options: PEOPLE.slice(0, 4), searchable: false },
  render: (args) => (
    <div className="fixed inset-x-0 bottom-0 p-2">
      <Controlled {...args} aria-label="Reviewer" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('combobox', { name: 'Reviewer' });
    await userEvent.click(trigger);
    const list = await canvas.findByRole('listbox');
    const panel = list.closest('[data-side]') as HTMLElement;
    await expect(panel).toHaveAttribute('data-side', 'top');
    const box = panel.getBoundingClientRect();
    await expect(box.top).toBeGreaterThanOrEqual(0);
    await expect(box.bottom).toBeLessThanOrEqual(trigger.getBoundingClientRect().top);
    /* Each row is what the pointer finds at its own centre. */
    for (const option of within(list).getAllByRole('option')) {
      const r = option.getBoundingClientRect();
      await expect(option.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))).toBe(true);
    }
  },
};
