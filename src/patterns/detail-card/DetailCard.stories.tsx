import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { DetailCard, type DetailCardPerson, type DetailCardValue } from './DetailCard';
import { SIDE_BY_SIDE } from '../../lib/story-a11y';
import { DateFormatProvider } from '../../lib/format-date';
import { PROJECT_MANAGER_ASSIGNEES_LOCKED } from '../../lib/project-manager-rights';

const PEOPLE = [{ name: 'Marvin R' }, { name: 'John Kestrel' }, { name: 'Jane Doe' }, { name: 'Amy Lee' }];

const OPTIONS = {
  people: PEOPLE,
  roles: ['QA', 'Design', 'Assignee'],
  cycles: [
    { value: 'c18', code: 'C18', start: '2025-09-20', end: '2026-10-02' },
    { value: 'c19', code: 'C19', start: '2026-10-03', end: '2026-10-16' },
  ],
  /* The Super Admin's lists, the same in every domain (AV VCP-14316), and the domain's own tags. */
  projects: ['VCP', 'OfferPump', 'WHU', 'NT', 'CAF', 'QA1000', 'SelfieCash'],
  categories: ['Bug', 'Improvement', 'New Feature'],
  tags: ['Governance', 'HR', 'Finance', 'Legal', 'PM'],
};

const VIEWING: DetailCardValue = {
  initiators: [{ name: 'Marvin R' }, { name: 'Amy Lee' }],
  assignees: [
    { name: 'John Kestrel', points: 5 },
    { name: 'Jane Doe', points: 5 },
  ],
  startDate: '2025-10-01',
  dueDate: '2099-10-01',
  cycle: 'c18',
  status: 'In Progress',
  urgency: 'Low',
  type: 'Type 1',
  project: 'VCP',
  category: 'Bug',
  tags: ['Governance'],
  capacityPoints: 10,
  deploymentDate: '2025-10-07',
  dateInitiated: '2025-09-01',
  dateAccepted: '2025-09-12',
};

const meta = {
  title: 'Patterns/DetailCard',
  component: DetailCard,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'The facts about one Added Value, down the right of its page. `type` picks which of the four cards it is ' +
          '(`viewing`, `initiated`, `editing`, `new`), each a fixed list of fields; `domain` trims it (Product has no Cycle). ' +
          'Values in as `value`, changes out through `onChange`, dropdown choices as `options`.',
      },
    },
  },
  args: { type: 'viewing', value: VIEWING, options: OPTIONS, viewerCount: 3, onViewers: fn() },
  argTypes: {
    type: { control: 'inline-radio', options: ['viewing', 'initiated', 'editing', 'new'] },
    domain: { control: 'inline-radio', options: ['design', 'development'] },
  },
  decorators: [
    (Story, context) =>
      /* The side-by-side story frames its own cards. */
      context.parameters.layout === 'fullscreen' ? (
        <Story />
      ) : (
        <div className="w-116 max-w-full bg-surface-canvas p-4">
          <Story />
        </div>
      ),
  ],
} satisfies Meta<typeof DetailCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Viewing: every field, as tags and chips. The pill at the top right is the viewers placeholder. */
export const Viewing: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    for (const name of ['Initiator', 'Assignee', 'Start Date', 'Due Date', 'Cycle', 'Status', 'Urgency', 'Type', 'Project', 'Tags', 'Capacity Points']) {
      await expect(canvas.getByRole('group', { name })).toBeVisible();
    }
    /* The category is a tag under Tags, first; there is no AV Category row. */
    await expect(canvas.queryByRole('group', { name: 'AV Category' })).toBeNull();
    await expect(canvas.getByRole('group', { name: 'Tags' })).toHaveTextContent(/^Tags\s*Bug\s*Governance$/);
    /* Every date reads dd/mm/yyyy, like every date in the system. */
    for (const date of ['01/10/2025', '01/10/2099', '07/10/2025', '01/09/2025', '12/09/2025']) {
      await expect(canvas.getByText(date)).toBeVisible();
    }
    await userEvent.click(canvas.getByRole('button', { name: '3 viewers' }));
    await expect(args.onViewers).toHaveBeenCalledTimes(1);
  },
};

/** With `viewers`, the pill is the picker: hover for the list, press to search, add and remove. */
export const ManagingViewers: Story = {
  render: function Render(args) {
    const people = [
      { id: 'maya', name: 'Maya Bennett' },
      { id: 'liam', name: 'Liam Carter' },
      { id: 'adam', name: 'Adam Reyes' },
    ];
    const [viewing, setViewing] = React.useState(people.slice(0, 2));
    return (
      <div className="h-[28rem]">
        <DetailCard
          {...args}
          viewerCount={undefined}
          viewers={{
            viewers: viewing,
            candidates: people,
            onAdd: (person) => setViewing((list) => [...list, person]),
            onRemove: (person) => setViewing((list) => list.filter((item) => item.id !== person.id)),
          }}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '2 viewers' }));
    await userEvent.type(await canvas.findByRole('textbox', { name: 'Search people by name' }), 'Ad');
    await userEvent.click(canvas.getByRole('button', { name: /Adam Reyes/ }));
    await expect(canvas.getByRole('button', { name: '3 viewers' })).toBeInTheDocument();
  },
};

/** Give the app the person's locale (`DateFormatProvider`) and the card's dates follow it: here en-US, month first. */
export const InThePersonsLocale: Story = {
  render: (args) => (
    <DateFormatProvider locale="en-US">
      <DetailCard {...args} />
    </DateFormatProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('09/12/2025')).toBeVisible();
    await expect(canvas.getByText('10/07/2025')).toBeVisible();
  },
};

/** Editing: the same fields as inputs, with a + beside Initiator and Assignee. Changes come out through `onChange`. */
export const Editing: Story = {
  args: { type: 'editing', viewerCount: undefined, onChange: fn() },
  render: (args) => {
    const [value, setValue] = React.useState<DetailCardValue>(args.value);
    return <DetailCard {...args} value={value} onChange={(next) => { setValue(next); args.onChange?.(next); }} />;
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('group', { name: 'Status' })).toBeNull();
    /* Capacity points is a dropdown of 0, 1, 2, 3, 5, 8, 13. */
    await userEvent.click(canvas.getByRole('combobox', { name: /^Capacity Points/ }));
    await expect(within(canvasElement).getAllByRole('option').map((o) => o.textContent)).toEqual(['0', '1', '2', '3', '5', '8', '13']);
    await userEvent.click(within(canvasElement).getByRole('option', { name: '8' }));
    await expect(canvas.getByRole('combobox', { name: /^Capacity Points/ })).toHaveTextContent('8');
  },
};

/**
 * Type and Urgency, edited (decided 8 Dec 2026, from the live product's pickers): every row carries its glyph, as the
 * tag draws it when read, and the field shows it beside the pick. A Type row adds the type's full name and what it
 * covers, the live product's words. Urgency stays Low, Normal, High, Urgent.
 */
export const TypeAndUrgencyPickers: Story = {
  name: 'Editing, Type and Urgency pickers',
  args: { type: 'editing', viewerCount: undefined, onChange: fn() },
  render: (args) => {
    const [value, setValue] = React.useState<DetailCardValue>(args.value);
    return <DetailCard {...args} value={value} onChange={(next) => { setValue(next); args.onChange?.(next); }} />;
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox', { name: /^Urgency/ }));
    await expect(within(canvasElement).getAllByRole('option').map((o) => o.textContent)).toEqual(['Low', 'Normal', 'High', 'Urgent']);
    await userEvent.click(within(canvasElement).getByRole('option', { name: 'High' }));
    await expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ urgency: 'High' }));
    /* The field shows the pick's glyph, drawn and not read. */
    const urgency = canvas.getByRole('combobox', { name: /^Urgency/ });
    await expect(urgency).toHaveTextContent('High');
    await expect(urgency.querySelector('svg.text-accent-warning-outline-content-default')).toHaveAttribute('aria-hidden', 'true');
    /* Type's rows: the full name, then what it covers. Left open. */
    await userEvent.click(canvas.getByRole('combobox', { name: /^Type/ }));
    const type2 = within(canvasElement).getByRole('option', { name: /^Type 2 - Indirect \/ Enablement \/ Optimization/ });
    await expect(type2).toHaveTextContent('enables better optimization, decision-making, efficiency, or performance over time.');
  },
};

/**
 * `readOnly`: a multipart part's edit page (Figma `1404:132644`) greys the fields it takes from its parent —
 * Project, Tags, Type and Urgency. They show their values but can't be opened or changed.
 */
export const EditingWithReadOnlyFields: Story = {
  name: 'Editing, some fields read-only',
  args: { type: 'editing', viewerCount: undefined, onChange: fn(), readOnly: ['project', 'tags', 'type', 'urgency'] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    /* Each field's control, by its name (a select without search is a combobox; one with search, Project and Tags, a button). */
    const control = (name: string) => canvas.getAllByLabelText(new RegExp(`^${name}`)).find((el) => el.matches('button, [role="combobox"]'))!;
    for (const name of ['Project', 'Tags', 'Type', 'Urgency']) {
      await expect(control(name)).toBeDisabled();
    }
    /* The rest still change. */
    await expect(canvas.getByRole('combobox', { name: /^Capacity Points/ })).toBeEnabled();
  },
};

/**
 * People are added, edited and removed in the card, as the design's flow draws it: the + opens a form under the
 * chips (a user, a role, capacity points, then Cancel and Add), a chip's pencil turns it into that form (Save), its ✕
 * removes it. The + is dimmed while a form is open.
 */
export const EditingPeople: Story = {
  args: { type: 'editing', viewerCount: undefined, onChange: fn() },
  render: (args) => {
    const [value, setValue] = React.useState<DetailCardValue>(args.value);
    return <DetailCard {...args} value={value} onChange={(next) => { setValue(next); args.onChange?.(next); }} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const assignees = within(canvas.getByRole('group', { name: 'Assignee' }));
    /* Add: the + opens the form and is dimmed meanwhile. */
    await userEvent.click(assignees.getByRole('button', { name: 'Add assignee' }));
    await expect(assignees.getByRole('button', { name: 'Add assignee' })).toBeDisabled();
    /* The + went dim, so focus went into the form: the "User" field. */
    await waitFor(() => expect(assignees.getByRole('button', { name: /^User/ })).toHaveFocus());
    await userEvent.click(assignees.getByRole('button', { name: /^User/ }));
    await userEvent.click(within(canvasElement).getByRole('option', { name: 'Amy Lee' }));
    await userEvent.click(assignees.getByRole('button', { name: 'Add' }));
    await expect(assignees.getByText('Amy Lee')).toBeVisible();
    /* Added: the form is gone and the + is back, with focus on it. */
    await waitFor(() => expect(assignees.getByRole('button', { name: 'Add assignee' })).toHaveFocus());
    /* Remove: the ✕ takes a chip out — the last one, so focus goes to the +. */
    await userEvent.click(assignees.getByRole('button', { name: 'Remove Amy Lee' }));
    await expect(assignees.queryByText('Amy Lee')).toBeNull();
    await waitFor(() => expect(assignees.getByRole('button', { name: 'Add assignee' })).toHaveFocus());
    /* Cancel on the add form: back to the +. */
    await userEvent.click(assignees.getByRole('button', { name: 'Add assignee' }));
    await userEvent.click(assignees.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(assignees.getByRole('button', { name: 'Add assignee' })).toHaveFocus());
    /* Edit: the pencil turns a chip into the form, with Save. */
    await userEvent.click(assignees.getByRole('button', { name: 'Edit John Kestrel' }));
    await expect(assignees.getByRole('button', { name: 'Save' })).toBeVisible();
    /* In place: the form sits where the first chip was, so the second chip still follows it. */
    const form = assignees.getByRole('button', { name: 'Save' }).closest('form') as HTMLElement;
    const second = assignees.getByRole('button', { name: 'Edit Jane Doe' });
    await expect(form.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await userEvent.click(assignees.getByRole('button', { name: 'Cancel' }));
    await expect(assignees.getByText('John Kestrel')).toBeVisible();
    /* Cancel on an edit: focus is on that chip's pencil. */
    await waitFor(() => expect(assignees.getByRole('button', { name: 'Edit John Kestrel' })).toHaveFocus());
    /* Remove a chip that has another after it: focus goes to the next chip's pencil. */
    await userEvent.click(assignees.getByRole('button', { name: 'Remove John Kestrel' }));
    await waitFor(() => expect(assignees.getByRole('button', { name: 'Edit Jane Doe' })).toHaveFocus());
    /* Several initiators; none has a pencil. */
    const initiator = within(canvas.getByRole('group', { name: 'Initiator' }));
    await expect(initiator.queryByRole('button', { name: /^Edit/ })).toBeNull();
    await expect(initiator.getByRole('button', { name: 'Remove Marvin R' })).toBeInTheDocument();
    await expect(initiator.getByRole('button', { name: 'Remove Amy Lee' })).toBeInTheDocument();
  },
};

/** An AV being created: only Initiator, Project, Tags, Type and Urgency. */
export const NewAV: Story = {
  args: { type: 'new', value: { initiators: [{ name: 'Marvin R' }], project: 'VCP', category: 'Bug', tags: ['Governance'], type: 'Type 1', urgency: 'Low' }, viewerCount: undefined },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('group', { name: 'Due Date' })).toBeNull();
    for (const name of ['Initiator', 'Project', 'Tags', 'Type', 'Urgency']) {
      await expect(canvas.getByRole('group', { name })).toBeVisible();
    }
    await expect(canvas.queryByRole('group', { name: 'AV Category' })).toBeNull();
  },
};

/**
 * Project and Tags (AV VCP-14316, designed 8 Dec 2026). **Project** is one pick from the same list in every domain,
 * shown as its name, as Type is. **Tags** is one list in two groups, one pick each: the **Category** (required) and
 * the domain's own tag (optional). No checkboxes: each group's pick is the highlighted row. A second pick in a group replaces
 * the first, and each pick closes the list (decided 8 Dec 2026), so the field shows what was added: the category, then the
 * domain tag, each with its ✕.
 */
export const ChoosingProjectAndTags: Story = {
  name: 'New, choosing a Project and Tags',
  args: { type: 'new', value: { initiators: [{ name: 'Marvin R' }] }, viewerCount: undefined, onChange: fn() },
  render: (args) => {
    const [value, setValue] = React.useState<DetailCardValue>(args.value);
    return (
      <div className="h-[36rem]">
        <DetailCard {...args} value={value} onChange={(next) => { setValue(next); args.onChange?.(next); }} />
      </div>
    );
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    /* Project: one pick, and the list closes. */
    await userEvent.click(canvas.getByRole('button', { name: /^Project/ }));
    await userEvent.click(canvas.getByRole('option', { name: 'VCP' }));
    await expect(canvas.queryByRole('option', { name: 'OfferPump' })).toBeNull();
    await expect(canvas.getByRole('button', { name: /^Project/ })).toHaveTextContent('VCP');
    /* Tags: one list, two groups. Each pick closes it and shows the tag; open it again for the next. */
    const tags = () => canvas.getByRole('button', { name: /^Tags/ });
    const pickTag = async (name: string) => {
      await userEvent.click(tags());
      await userEvent.click(canvas.getByRole('option', { name }));
      await expect(canvas.queryByRole('listbox')).toBeNull();
    };
    await userEvent.click(tags());
    await expect(canvas.getByRole('group', { name: 'Category · pick one' })).toBeVisible();
    await expect(canvas.getByRole('group', { name: 'Domain Tags · optional' })).toBeVisible();
    await userEvent.click(canvas.getByRole('option', { name: 'Bug' }));
    await expect(canvas.getByRole('button', { name: 'Remove Bug' })).toBeVisible();
    /* A second category replaces the first; so does a second domain tag. */
    await pickTag('Improvement');
    await pickTag('Governance');
    await pickTag('HR');
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ project: 'VCP', category: 'Improvement', tags: ['HR'] }),
    );
    await expect(canvas.queryByRole('button', { name: 'Remove Bug' })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Remove Governance' })).toBeNull();
    /* The field: the category first, then the domain tag, each removable. */
    await expect(canvas.getByRole('button', { name: 'Remove Improvement' }).compareDocumentPosition(canvas.getByRole('button', { name: 'Remove HR' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    /* Open again: each group's pick is the highlighted row. */
    await userEvent.click(tags());
    await expect(canvas.getByRole('option', { name: 'Improvement' })).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('option', { name: 'HR' })).toHaveAttribute('aria-selected', 'true');
    await expect(canvas.getByRole('option', { name: 'Bug' })).toHaveAttribute('aria-selected', 'false');
  },
};

/** An AV initiated to another domain: an "Initiated to" row, and no people or dates to plan. */
export const InitiatedToOtherDomain: Story = {
  args: { type: 'initiated', value: { ...VIEWING, status: 'Initiated', initiatedTo: [{ domain: 'Product', status: 'Initiated' }] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('group', { name: 'Initiated to' })).toBeVisible();
    await expect(canvas.queryByRole('group', { name: 'Assignee' })).toBeNull();
  },
};

/* People who carry an availability, so the Assignee form groups them and warns. */
const AVAILABILITY_PEOPLE: DetailCardPerson[] = [
  { name: 'John Kestrel', availability: 'available' },
  { name: 'Amy Lee', availability: 'available' },
  { name: 'Jane Doe', availability: 'busy', until: 'May 17' },
  { name: 'Eli Ross', availability: 'unavailable', until: 'May 30' },
];
const AVAILABILITY_OPTIONS = { ...OPTIONS, people: AVAILABILITY_PEOPLE };
const AVAILABILITY_BASE: DetailCardValue = {
  initiators: [{ name: 'Marvin R' }],
  project: 'VCP',
  category: 'Bug',
  tags: ['Governance'],
  type: 'Type 1',
  urgency: 'Low',
};
const AVAILABILITY_DATES = { startDate: '2026-03-02', dueDate: '2026-03-16', cycle: 'c19' };

/** Opens the Assignee form: the + for a new person, or a chip's pencil to change one. */
const openAssigneeForm = async (canvasElement: HTMLElement, chip?: string) => {
  const assignees = within(within(canvasElement).getByRole('group', { name: 'Assignee' }));
  await userEvent.click(assignees.getByRole('button', { name: chip ? `Edit ${chip}` : 'Add assignee' }));
  return assignees;
};

/**
 * Development only, for now. With no start date, due date or cycle there is nothing to check people against, so the
 * Assignee list says so and shows everyone in one group.
 */
export const AssigneeAvailabilityUnknown: Story = {
  args: { type: 'editing', viewerCount: undefined, options: AVAILABILITY_OPTIONS, value: { ...AVAILABILITY_BASE, assignees: [] } },
  play: async ({ canvasElement }) => {
    await openAssigneeForm(canvasElement);
    await userEvent.click(canvasElement.querySelector('form button[aria-haspopup="listbox"]') as HTMLElement);
    await expect(within(canvasElement).getByText(/availability is unknown/i)).toBeVisible();
  },
};

/** Once the dates are set the list is grouped Available, Busy and Unavailable (folded), each with when they are free. */
export const AssigneeAvailabilityKnown: Story = {
  args: { type: 'editing', viewerCount: undefined, options: AVAILABILITY_OPTIONS, value: { ...AVAILABILITY_BASE, ...AVAILABILITY_DATES, assignees: [] } },
  play: async ({ canvasElement }) => {
    await openAssigneeForm(canvasElement);
    await userEvent.click(canvasElement.querySelector('form button[aria-haspopup="listbox"]') as HTMLElement);
    await expect(within(canvasElement).queryByText(/availability is unknown/i)).toBeNull();
    /* Grouped by availability; the Unavailable group opens folded, so the list starts on people who can be assigned. */
    await expect(within(canvasElement).getByRole('option', { name: /Jane Doe/ })).toBeVisible();
    await expect(within(canvasElement).getByText('Unavailable')).toBeVisible();
  },
};

/** A busy person: an amber edge and a warning, and they can still be added. */
export const BusyAssignee: Story = {
  args: {
    type: 'editing',
    viewerCount: undefined,
    options: AVAILABILITY_OPTIONS,
    value: { ...AVAILABILITY_BASE, ...AVAILABILITY_DATES, assignees: [{ name: 'Jane Doe', description: 'Assignee', points: 3, availability: 'busy', until: 'May 17' }] },
  },
  play: async ({ canvasElement }) => {
    const assignees = await openAssigneeForm(canvasElement, 'Jane Doe');
    await expect(assignees.getByText(/busy during the selected dates, but can still be assigned/i)).toBeVisible();
    await expect(assignees.getByRole('button', { name: 'Save' })).toBeEnabled();
  },
};

/** An unavailable person: a red edge and an error, and Add or Save stays off. */
export const UnavailableAssignee: Story = {
  args: {
    type: 'editing',
    viewerCount: undefined,
    options: AVAILABILITY_OPTIONS,
    value: { ...AVAILABILITY_BASE, ...AVAILABILITY_DATES, assignees: [{ name: 'Eli Ross', description: 'Assignee', points: 3, availability: 'unavailable', until: 'May 30' }] },
  },
  play: async ({ canvasElement }) => {
    const assignees = await openAssigneeForm(canvasElement, 'Eli Ross');
    await expect(assignees.getByText(/not available during the selected dates and cannot be assigned/i)).toBeVisible();
    await expect(assignees.getByRole('button', { name: 'Save' })).toBeDisabled();
  },
};

/**
 * The dates changed after people were added. Each chip that is now busy or unavailable takes the warning's colour on
 * its edge and says so under it, by name, so with many assignees it is clear whose note it is. The chip still hugs
 * its content; the note sits under it.
 */
export const AssigneesFlaggedAfterDatesChange: Story = {
  args: {
    type: 'editing',
    viewerCount: undefined,
    options: AVAILABILITY_OPTIONS,
    value: {
      ...AVAILABILITY_BASE,
      ...AVAILABILITY_DATES,
      assignees: [
        { name: 'Jane Doe', description: 'Assignee', points: 3, availability: 'busy', until: 'May 17' },
        { name: 'Eli Ross', description: 'Assignee', points: 2, availability: 'unavailable', until: 'May 30' },
        { name: 'John Kestrel', description: 'Assignee', points: 5, availability: 'available' },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const assignees = within(within(canvasElement).getByRole('group', { name: 'Assignee' }));
    await expect(assignees.getByText('Jane Doe is busy during the selected dates, but can still be assigned.')).toBeVisible();
    await expect(assignees.getByText('Eli Ross is not available during the selected dates and cannot be assigned.')).toBeVisible();
    /* Only the flagged chips carry a note. */
    await expect(assignees.queryByText(/John Kestrel is/)).toBeNull();
  },
};

/** An AV already initiated to another domain: no one can be added to it here, and the + says why. */
export const InitiatedAssigneesLocked: Story = {
  args: {
    type: 'editing',
    viewerCount: undefined,
    options: AVAILABILITY_OPTIONS,
    value: {
      ...AVAILABILITY_BASE,
      ...AVAILABILITY_DATES,
      assignees: [{ name: 'John Kestrel', description: 'Assignee', points: 3, availability: 'available' }],
      initiatedTo: [{ domain: 'Product', status: 'Initiated' }],
    },
  },
  play: async ({ canvasElement }) => {
    const assignees = within(within(canvasElement).getByRole('group', { name: 'Assignee' }));
    const add = assignees.getByRole('button', { name: 'Add assignee' });
    await expect(add).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(add);
    /* It does nothing: no form opened. */
    await expect(assignees.queryByRole('button', { name: 'Cancel' })).toBeNull();
    /* Only adding is locked: the chip can still be edited and removed. */
    await expect(assignees.getByRole('button', { name: 'Remove John Kestrel' })).toBeInTheDocument();
  },
};

/**
 * A Project Manager without *Assign and remove people*, editing an AV they didn't raise (decided 9 Dec 2026, Figma Note · 12): `lockAssignees`
 * given a sentence locks the whole field. The + is dimmed as on an initiated AV and says this instead, and the chips have no pencil and no ✕.
 */
export const AssigneesLockedForAProjectManager: Story = {
  args: {
    type: 'editing',
    viewerCount: undefined,
    options: AVAILABILITY_OPTIONS,
    lockAssignees: PROJECT_MANAGER_ASSIGNEES_LOCKED,
    value: {
      ...AVAILABILITY_BASE,
      ...AVAILABILITY_DATES,
      assignees: [
        { name: 'John Kestrel', description: 'Assignee', points: 3, availability: 'available' },
        { name: 'Jane Doe', description: 'QA', points: 2, availability: 'available' },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const assignees = within(within(canvasElement).getByRole('group', { name: 'Assignee' }));
    const add = assignees.getByRole('button', { name: 'Add assignee' });
    await expect(add).toHaveAttribute('aria-disabled', 'true');
    await expect(add).toHaveAccessibleDescription(PROJECT_MANAGER_ASSIGNEES_LOCKED);
    await userEvent.click(add);
    await expect(assignees.queryByRole('button', { name: 'Cancel' })).toBeNull();
    /* Who is on it shows; nothing on the chips changes it. */
    await expect(assignees.getByText('John Kestrel')).toBeInTheDocument();
    await expect(assignees.queryByRole('button', { name: /^(Edit|Remove) / })).toBeNull();
    /* The Initiator field is not part of the lock. */
    const initiators = within(within(canvasElement).getByRole('group', { name: 'Initiator' }));
    await expect(initiators.getByRole('button', { name: 'Add initiator' })).not.toHaveAttribute('aria-disabled');
  },
};

/**
 * One box per domain the AV was initiated to, each with the domain's name on the left and its current status on
 * the right, in the order given. Initiating to another domain adds another box under "Initiated to".
 */
export const InitiatedToSeveralDomains: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: {
    type: 'initiated',
    value: {
      ...VIEWING,
      status: 'Initiated',
      initiatedTo: [
        { domain: 'Product', status: 'Initiated' },
        { domain: 'Development', status: 'In Progress' },
        { domain: 'Content', status: 'Draft' },
        { domain: 'Governance', status: 'Pending' },
        { domain: 'Partners', status: 'Accepted' },
        { domain: 'Quality Assurance', status: 'For QA' },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const group = within(within(canvasElement).getByRole('group', { name: 'Initiated to' }));
    await expect(group.getAllByRole('listitem')).toHaveLength(6);
    await expect(group.getByText('Quality Assurance')).toBeVisible();
  },
};

/** Product has no Cycle; Development has every field. */
export const ProductHasNoCycle: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { domain: 'design' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('group', { name: 'Cycle' })).toBeNull();
    await expect(canvas.getByRole('group', { name: 'Start Date' })).toBeVisible();
  },
};

/**
 * Submitted without a Project or a Category: each field's message under it, and the field marked invalid. A missing
 * category is `errors.category`, shown under Tags; a domain tag is never required. The page words the messages and
 * raises one Missing input toast per field (`missingInput('Project')`, `missingInput('Category')`).
 */
export const WithoutAProjectOrACategory: Story = {
  name: 'New, without a Project or a Category',
  args: {
    type: 'new',
    value: { initiators: [{ name: 'Marvin R' }], type: 'Type 1', urgency: 'Low' },
    errors: { project: 'Please select a project before submitting.', category: 'Please select a category before submitting.' },
    viewerCount: undefined,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Please select a project before submitting.')).toBeVisible();
    await expect(canvas.getByText('Please select a category before submitting.')).toBeVisible();
    await expect(canvas.getByRole('button', { name: /^Project/ })).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByRole('button', { name: /^Tags/ })).toHaveAttribute('aria-invalid', 'true');
  },
};

/** An Initiator is required: with none, `errors.initiators` shows under the (empty) chips, and the field's group is described by it, as every other field's error is (no alert: the page's toast announces it). The page words it. */
export const WithoutAnInitiator: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { chromatic: { disableSnapshot: true } },
  args: { type: 'new', value: { initiators: [] }, errors: { initiators: 'Please select at least one initiator before submitting' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const message = canvas.getByText('Please select at least one initiator before submitting');
    await expect(message).toBeVisible();
    await expect(message).not.toHaveAttribute('role');
    await expect(canvas.getByRole('group', { name: 'Initiator' })).toHaveAccessibleDescription('Please select at least one initiator before submitting');
  },
};

/** Both themes. */
export const LightAndDark: Story = {
  /* Two identical cards side by side, one per theme: the landmark-uniqueness rules stand down. */
  parameters: { layout: 'fullscreen', controls: { disable: true }, ...SIDE_BY_SIDE },
  render: (args) => (
    <div className="grid grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined}>
          <div className="bg-surface-canvas p-6">
            <DetailCard {...args} />
          </div>
        </div>
      ))}
    </div>
  ),
};

/**
 * Editing, a people chip shows its edit and remove buttons on hover, and they widen it. So the lines break at rest
 * as if a chip were already wide: **Jane Henderson** would only just fit beside John, so she starts the next line,
 * and hovering her (or anyone, Initiator or Assignee) widens the chip into room its line already has. Nothing
 * changes line. (Before, Jane wrapped away from the pointer and back, over and over.)
 */
export const ChipsHoldTheirLinesOnHover: Story = {
  args: {
    type: 'editing',
    viewerCount: undefined,
    value: {
      ...VIEWING,
      assignees: [
        { name: 'John Kestrel', description: 'Assignee', points: 5 },
        { name: 'Jane Henderson', description: 'QA', points: 3 },
        { name: 'Ana Lee', description: 'QA', points: 1 },
        { name: 'Maximilian Oyelaran', description: 'Design', points: 2 },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chip = (button: string) => canvas.getByRole('button', { name: button }).closest('.group') as HTMLElement;
    const top = (button: string) => chip(button).getBoundingClientRect().top;
    /* Jane would not fit beside John once widened, so she starts the next line, with Ana beside her. */
    await waitFor(() => expect(top('Edit Jane Henderson')).toBeGreaterThan(top('Edit John Kestrel')));
    await expect(top('Edit Ana Lee')).toBe(top('Edit Jane Henderson'));
    /* Hovering any chip, Initiator or Assignee, moves nothing to another line. */
    const all = ['Remove Marvin R', 'Remove Amy Lee', 'Edit John Kestrel', 'Edit Jane Henderson', 'Edit Ana Lee', 'Edit Maximilian Oyelaran'];
    const before = all.map(top);
    for (const button of all) {
      await userEvent.hover(chip(button));
      await new Promise((r) => setTimeout(r, 300));
      await expect(all.map(top)).toEqual(before);
      await userEvent.unhover(chip(button));
    }
  },
};
