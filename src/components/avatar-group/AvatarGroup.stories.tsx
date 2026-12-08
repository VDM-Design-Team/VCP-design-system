import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { AvatarGroup } from './AvatarGroup';
import { Avatar } from '../../atoms/avatar';
import { Badge } from '../../atoms/badge';

const photo = (hue: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
      `<rect width="64" height="64" fill="hsl(${hue} 42% 52%)"/>` +
      `<circle cx="32" cy="25" r="12" fill="hsl(${hue} 38% 86%)"/>` +
      `<path d="M6 64c0-14 12-23 26-23s26 9 26 23z" fill="hsl(${hue} 38% 86%)"/>` +
      `</svg>`,
  )}`;

const TEAM = [
  'Ali Rahman',
  'Eve Chen',
  'Marcus Okonkwo',
  'Priya Nair',
  'Sofia Almeida',
  'Tom Whitfield',
  'Yuki Tanaka',
];

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'] as const;

const meta = {
  title: 'Components/Display/AvatarGroup',
  component: AvatarGroup,
  parameters: {
    docs: {
      description: {
        component:
          'An overlapping stack of people, with the tail collapsed into a `+N` chip. It composes ' +
          '`Avatar` and passes its own `size` straight down, so a stack and a lone avatar beside ' +
          'it are never a pixel apart. **The whole stack announces as one labelled image** — ' +
          '"Assignees: Ali Rahman, Eve Chen and 3 others" — rather than as a list of unlabelled ' +
          'pictures. The `+3` chip is `aria-hidden`; its meaning is in that label.',
      },
    },
  },
  args: { people: TEAM.slice(0, 5), max: 4, size: 'md', label: 'Assignees' },
  argTypes: {
    size: { control: 'radio', options: SIZES },
    max: { control: { type: 'number', min: 1, max: 8 } },
    people: { control: false },
  },
} satisfies Meta<typeof AvatarGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Two people, no overflow. Announced as "Assignees: Ali Rahman and Eve Chen". */
export const Two: Story = {
  args: { people: TEAM.slice(0, 2) },
};

/** Five people with `max={5}` — everyone drawn, still no chip. */
export const Five: Story = {
  args: { people: TEAM.slice(0, 5), max: 5 },
};

/**
 * Past `max`, the tail collapses. The chip is neutral on purpose: it is a count,
 * not a person, so it must not read as one more tone in the hash.
 */
export const Overflow: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {[2, 3, 4].map((max) => (
        <div key={max} className="flex items-center gap-3">
          <AvatarGroup {...args} people={TEAM} max={max} />
          <span className="text-caption-sm-semibold text-text-tertiary">
            max={max} — announces “{TEAM.slice(0, max).join(', ')} and {TEAM.length - max} others”
          </span>
        </div>
      ))}
    </div>
  ),
};

/** The same three steps as `Avatar`, with the overlap scaled to match. */
/**
 * `tooltips` says who each avatar is when the pointer rests on it: the name, and the `role` when there is one. The `+N` chip lists the people it hides, separated by commas. It is for the pointer only: the stack is still
 * one labelled image with no extra tab stops, and its label carries the same names and roles for a keyboard or screen-reader user.
 */
export const WithTooltips: Story = {
  args: {
    label: 'Members',
    tooltips: true,
    max: 3,
    people: [
      { name: 'Ali Rahman', role: 'Assignee' },
      { name: 'Eve Chen', role: 'Reviewer' },
      { name: 'Marcus Okonkwo' },
      { name: 'Priya Nair', role: 'Designer' },
      { name: 'Sofia Almeida' },
    ],
  },
  decorators: [
    (Story) => (
      <div className="px-8 pb-24 pt-12">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const stack = within(canvasElement).getByRole('img', { name: /Members: Ali Rahman \(Assignee\), Eve Chen \(Reviewer\), Marcus Okonkwo and 2 others/ });
    /* The stack is still one stop: nothing inside is focusable. */
    await expect(stack.querySelectorAll('[tabindex], button, a')).toHaveLength(0);
    const body = within(document.body);
    const avatars = stack.querySelectorAll('[data-tooltip]');
    await userEvent.hover(avatars[0] as HTMLElement);
    /* The bubble opens after the hover delay. */
    await waitFor(() => expect(body.getByText('Ali Rahman (Assignee)')).toBeVisible());
    await userEvent.unhover(avatars[0] as HTMLElement);
    /* The chip lists the two it hides. */
    const chip = avatars[avatars.length - 1] as HTMLElement;
    await expect(chip).toHaveTextContent('+2');
    await userEvent.hover(chip);
    await waitFor(() => expect(body.getByText('Priya Nair (Designer), Sofia Almeida')).toBeVisible());
  },
};

/**
 * With each person's `domain`, the tooltips read as Figma's Manage table draws them (`2007:182516`): "Jack Morgan
 * (Development) — Assignee", each on one line (the bubble is `wide`), and the `+N` chip lists the people it hides one
 * to a line. Someone can hold two roles: pass them as one string ("Initiator, Assignee").
 */
export const WithDomains: Story = {
  args: {
    label: 'Members',
    tooltips: true,
    max: 2,
    people: [
      { name: 'Jack Morgan', domain: 'Development', role: 'Assignee' },
      { name: 'Ashley Reed', domain: 'Development', role: 'Assignee' },
      { name: 'Frank Ito', domain: 'Product', role: 'Initiator, Assignee' },
      { name: 'Lena Novak', domain: 'Development', role: 'Initiator' },
    ],
  },
  decorators: [
    (Story) => (
      <div className="px-8 pb-28 pt-12">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const stack = within(canvasElement).getByRole('img', {
      name: 'Members: Jack Morgan (Development) — Assignee, Ashley Reed (Development) — Assignee and 2 others',
    });
    /* The role is set apart (so it can't break from its dash), so the line is found by the tooltip's whole text. */
    const tip = (text: string) =>
      [...document.querySelectorAll<HTMLElement>('[role="tooltip"]')].find((t) => t.textContent?.includes(text));
    const line = (el: HTMLElement) => parseFloat(getComputedStyle(el).lineHeight);
    const avatars = stack.querySelectorAll('[data-tooltip]');
    await userEvent.hover(avatars[0] as HTMLElement);
    await waitFor(() => expect(tip('Jack Morgan (Development) — Assignee')).toBeVisible());
    /* One line: "— Assignee" doesn't wrap under the name (it did in the 256 bubble, 26 Nov 2026). */
    const jack = tip('Jack Morgan (Development) — Assignee')!;
    await expect(jack.getBoundingClientRect().height).toBeLessThan(line(jack) * 1.5 + 16);
    await userEvent.unhover(avatars[0] as HTMLElement);
    /* The chip: one person to a line. */
    const chip = avatars[avatars.length - 1] as HTMLElement;
    await userEvent.hover(chip);
    await waitFor(() => expect(tip('Frank Ito (Product) — Initiator, Assignee')).toBeVisible());
    const hidden = tip('Frank Ito (Product) — Initiator, Assignee')!;
    await expect(hidden).toHaveTextContent('Lena Novak (Development) — Initiator');
    await expect(hidden.getBoundingClientRect().height).toBeLessThan(line(hidden) * 2.5 + 16);
  },
};

/**
 * A `+1` would hide one person it could have shown, so the chip only appears for two or more. With `max={2}` (what a table uses, three slots in all): three people are all drawn, four are two faces and a `+2`.
 */
export const NeverPlusOne: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex flex-col gap-4">
      {[3, 4, 5].map((count) => (
        <div key={count} className="flex items-center gap-3">
          <AvatarGroup people={TEAM.slice(0, count)} max={2} label="Members" />
          <span className="text-caption-sm-semibold text-text-tertiary">{count} people, max=2</span>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    /* Three: all drawn, no chip. Four: two faces and "+2". */
    await expect(c.getByRole('img', { name: 'Members: Ali Rahman, Eve Chen and Marcus Okonkwo' })).toBeInTheDocument();
    await expect(c.getByRole('img', { name: 'Members: Ali Rahman, Eve Chen and 2 others' })).toBeInTheDocument();
    await expect(c.getByRole('img', { name: 'Members: Ali Rahman, Eve Chen and 3 others' })).toBeInTheDocument();
    await expect(c.queryByText('+1')).toBeNull();
  },
};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {SIZES.map((size) => (
        <div key={size} className="flex items-center gap-3">
          <span className="w-6 text-caption-sm-semibold text-text-tertiary">{size}</span>
          <AvatarGroup {...args} people={TEAM} size={size} />
        </div>
      ))}
    </div>
  ),
};

/**
 * Two people, as Figma's `Profile_Initials` "Multiple Users" draws them: the stack is 30 / 44 / 58 / 64 wide at 16 / 24 / 32 / 36, because each circle
 * overlaps the next by 2 / 4 / 6 / 8 and keeps a 1 border inside its own box.
 */
export const TwoPeopleAsFigmaDrawsThem: Story = {
  render: (args) => (
    <div className="flex items-end gap-6">
      {(['xs', 'sm', 'md', 'lg'] as const).map((size) => (
        <AvatarGroup {...args} key={size} people={TEAM.slice(0, 2)} size={size} />
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const widths = Array.from(canvasElement.querySelectorAll<HTMLElement>('[role="img"]')).map((el) => Math.round(el.getBoundingClientRect().width));
    await expect(widths).toEqual([30, 44, 58, 64]);
  },
};

/**
 * Photos, initials and a failed URL in one stack — the fallback is per person.
 * The leftmost person is on top, each one after them tucked behind the one before.
 */
export const MixedSources: Story = {
  args: {
    people: [
      { name: 'Ali Rahman', src: photo(210) },
      { name: 'Eve Chen', src: photo(150) },
      { name: 'Marcus Okonkwo', src: '/no-such-portrait.png' },
      { name: 'Priya Nair' },
      { name: 'Sofia Almeida' },
      { name: 'Tom Whitfield' },
    ],
  },
};

/**
 * The realistic case: an assignees row in a table. The stack is decorative-ish
 * detail beside the row's own text, so it carries a `label` that says what the
 * pile of faces *is* — without it a screen reader gets a bare list of names with
 * no idea why they are there.
 */
export const AssigneesRow: Story = {
  render: () => (
    <div className="w-full max-w-2xl overflow-hidden rounded-md border border-stroke-subtle bg-surface-elevated">
      {[
        { task: 'Migrate token pipeline', status: 'In progress', people: TEAM.slice(0, 2) },
        { task: 'Audit contrast on accent tones', status: 'For QA', people: TEAM.slice(1, 6) },
        { task: 'Ship AvatarGroup', status: 'Blocked', people: TEAM },
      ].map((row, i) => (
        <div
          key={row.task}
          className={`flex items-center gap-4 px-4 py-3 ${i > 0 ? 'border-t border-stroke-subtle' : ''}`}
        >
          <span className="min-w-0 flex-1 truncate text-label-sm-medium text-text-primary">{row.task}</span>
          <Badge tone="neutral" size="sm">
            {row.status}
          </Badge>
          <AvatarGroup people={row.people} size="sm" max={3} label="Assignees" />
        </div>
      ))}
    </div>
  ),
};

/**
 * When each person needs to be reachable — a profile link, a remove button — the
 * stack is the wrong shape. Render a real list with visible names, and let each
 * avatar go back to being decorative.
 */
export const WhenNotToStack: Story = {
  render: () => (
    <ul className="flex flex-col gap-2">
      {TEAM.slice(0, 3).map((name) => (
        <li key={name} className="flex items-center gap-2">
          <Avatar name={name} size="sm" />
          <a className="text-label-sm-medium text-text-link-default underline underline-offset-4" href="#">
            {name}
          </a>
        </li>
      ))}
    </ul>
  ),
};

/** Every class is a semantic token, so dark comes for free. */
export const LightAndDark: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="grid grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined}>
          <div className="flex min-h-40 flex-col gap-5 bg-surface-canvas p-8">
            {SIZES.map((size) => (
              <AvatarGroup key={size} people={TEAM} size={size} max={4} label="Assignees" />
            ))}
            <AvatarGroup people={TEAM.slice(0, 2)} label="Reviewers" />
            <div className="rounded-md bg-surface-elevated p-4">
              <AvatarGroup people={TEAM} max={5} label="Attending" />
            </div>
          </div>
        </div>
      ))}
    </div>
  ),
};
