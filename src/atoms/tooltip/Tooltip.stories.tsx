import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { Tooltip } from './Tooltip';
import { Badge } from '../badge';
import { Button } from '../button';
import { IconButton } from '../icon-button';
import { A11Y_CONFIG } from '../../lib/story-a11y';

const meta = {
  title: 'Atoms/Tooltip',
  component: Tooltip,
  parameters: {
    docs: {
      description: {
        component:
          'A small floating label describing the element it is attached to. It opens on hover ' +
          '**and on keyboard focus**, wires the trigger with `aria-describedby`, stays open while ' +
          'the pointer moves onto it, and closes on Escape — the two halves of WCAG 2.1 §1.4.13. ' +
          'Placement is static: four sides, no collision detection, no flipping. ' +
          'Never put anything in a tooltip that is not also available elsewhere — it cannot be ' +
          'reached on touch, and it disappears. Never put anything interactive in one either; ' +
          'that is a Popover.',
      },
    },
  },
  args: {
    content: 'Reconciled nightly at 02:00 UTC',
    placement: 'top',
    /* Every story below supplies its own trigger via `render`; this is the
       default one the controls panel drives. */
    children: <Button variant="secondary">Last reconciliation</Button>,
  },
  argTypes: {
    placement: { control: 'radio', options: ['top', 'bottom', 'left', 'right'] },
    openDelay: { control: { type: 'number' } },
    defaultOpen: { control: 'boolean' },
    content: { control: 'text' },
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Hover it, or Tab to it. Both work; only one of them works for everyone. */
export const Default: Story = {
  render: (args) => (
    <div className="p-12">
      <Tooltip {...args}>
        <Button variant="secondary">Last reconciliation</Button>
      </Tooltip>
    </div>
  ),
};

/**
 * The four placements, forced open with `defaultOpen` so the geometry is visible
 * in one shot. There is no collision detection: each side is a fixed CSS offset
 * off the trigger, so a tooltip near a viewport edge will clip rather than flip.
 * Choose the side with room.
 */
export const Placements: Story = {
  name: 'Placements',
  render: (args) => (
    <div className="grid grid-cols-2 gap-16 p-16">
      {(['top', 'bottom', 'left', 'right'] as const).map((placement) => (
        <div key={placement} className="flex justify-center">
          <Tooltip {...args} placement={placement} defaultOpen content={`Placement “${placement}”`}>
            <Button variant="secondary">{placement}</Button>
          </Tooltip>
        </div>
      ))}
    </div>
  ),
};

/**
 * On a `Button`. The button already says what it does, so the tooltip adds
 * something the label cannot carry — a constraint, a timestamp, a shortcut.
 * If the tooltip is the only place that information exists, it is in the wrong
 * place: put it on the page.
 */
export const OnAButton: Story = {
  name: 'On a Button',
  render: (args) => (
    <div className="flex items-center gap-4 p-12">
      <Tooltip {...args} content="Ctrl + S">
        <Button>Save changes</Button>
      </Tooltip>
      <Tooltip {...args} content="Runs against the last closed period only">
        <Button variant="secondary">Reconcile</Button>
      </Tooltip>
    </div>
  ),
};

/**
 * On an `IconButton`. **Watch the double announcement.** `IconButton` requires
 * `label`, which is already the control's accessible name — a tooltip repeating
 * it makes a screen reader say the same words twice, once as the name and once
 * as the description.
 *
 * The first pair below is right: the tooltip says something the name does not.
 * The last one is the mistake — `content` and `label` are the same string.
 */
export const OnAnIconButton: Story = {
  name: 'On an IconButton',
  /* The third button is the "Don't" on purpose: it repeats its own name, which the house rule
     (vcp-description-repeats-name) would fail. Off for this story only, to show the mistake. */
  parameters: {
    a11y: {
      config: {
        checks: A11Y_CONFIG.checks,
        rules: A11Y_CONFIG.rules.map((rule) => ({ ...rule, enabled: false })),
      },
    },
  },
  render: (args) => (
    <div className="flex items-center gap-4 p-12">
      <Tooltip {...args} content="Delete — this cannot be undone">
        <IconButton icon="trash" label="Delete deliverable" variant="critical-primary" />
      </Tooltip>
      <Tooltip {...args} content="Filters apply to the current page only">
        <IconButton icon="funnel-simple" label="Filter results" variant="secondary" />
      </Tooltip>
      <Tooltip {...args} content="Edit deliverable">
        <IconButton icon="note-pencil" label="Edit deliverable" variant="secondary" />
      </Tooltip>
      <span className="text-caption-md-regular text-text-subtle">
        ← the third one duplicates its own accessible name. Don’t.
      </span>
    </div>
  ),
};

/**
 * Long content wraps at `max-w-64` rather than running off the screen — the
 * source pattern used `white-space: nowrap`, which cannot survive a real
 * sentence. Two or three lines is the ceiling: past that the content is not a
 * description, it is body copy, and it belongs on the page.
 */
export const LongText: Story = {
  name: 'Long text',
  render: (args) => (
    <div className="p-16">
      <Tooltip
        {...args}
        defaultOpen
        placement="bottom"
        content="Reconciliation compares every claim raised in the period against the ledger, and flags any row where the two disagree by more than a penny."
      >
        <Button variant="secondary">What does reconcile do?</Button>
      </Tooltip>
    </div>
  ),
};

/**
 * **Keyboard focus, demonstrable.** Click the first field, then press Tab. Every
 * control below is a tooltip trigger, and the tooltip appears on focus with no
 * delay — the hover delay is not applied to the keyboard route. Press Escape
 * while one is showing and it dismisses without moving focus (§1.4.13
 * "Dismissible"); Tab away and back to bring it again.
 *
 * A hover-only tooltip would show nothing at all in this story. That is the
 * failure this component is built to prevent.
 */
export const KeyboardFocus: Story = {
  name: 'Keyboard focus',
  render: (args) => (
    <div className="flex flex-col gap-6 px-24 py-12">
      <p className="max-w-96 text-body-sm-regular text-text-secondary">
        Start here, then press <kbd className="text-label-sm-medium">Tab</kbd> four times. Then press{' '}
        <kbd className="text-label-sm-medium">Esc</kbd>.
      </p>
      <div className="flex items-center gap-4">
        <Tooltip {...args} placement="bottom" content="Focus me with Tab — no delay">
          <Button variant="secondary">First</Button>
        </Tooltip>
        <Tooltip {...args} placement="bottom" content="Still no delay on focus">
          <Button variant="secondary">Second</Button>
        </Tooltip>
        <Tooltip {...args} placement="bottom" content="Escape dismisses this one">
          <IconButton icon="info" label="About reconciliation" variant="secondary" />
        </Tooltip>
        <Tooltip {...args} placement="bottom" content="aria-describedby points at this text">
          <Button>Last</Button>
        </Tooltip>
      </div>
    </div>
  ),
};

/**
 * The pointer can travel onto the tooltip and it stays open — §1.4.13
 * "Hoverable". The gap between trigger and bubble is padding on the positioner,
 * so there is no dead zone in the middle that would snap it shut halfway across.
 */
export const Hoverable: Story = {
  render: (args) => (
    <div className="p-16">
      <Tooltip
        {...args}
        placement="right"
        content="Move the pointer onto this bubble — it stays open, so a long description can actually be read."
      >
        <Button variant="secondary">Hover, then move onto the tooltip</Button>
      </Tooltip>
    </div>
  ),
};

/**
 * `followPointer`: for a trigger far wider than the bubble (a chart bar). The bubble opens
 * under the pointer, not at the middle of the trigger, and is pulled back so it stays
 * inside the viewport. It holds still once open, so the pointer can still reach it.
 */
export const FollowPointer: Story = {
  render: (args) => (
    <div className="p-16">
      <Tooltip {...args} followPointer placement="bottom" openDelay={0} content="Opens where the pointer entered">
        <Button variant="secondary" fullWidth>
          A trigger much wider than its tooltip: hover anywhere along it
        </Button>
      </Tooltip>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button');
    const box = trigger.getBoundingClientRect();
    const x = Math.round(box.left + box.width * 0.75);
    await userEvent.pointer({ target: trigger, coords: { clientX: x, clientY: box.top + box.height / 2 } });
    const tip = await waitFor(() => {
      const t = document.getElementById(trigger.getAttribute('aria-describedby')!.split(' ').pop()!) as HTMLElement;
      expect(t.parentElement).toHaveClass('opacity-100');
      return t;
    });
    const r = tip.getBoundingClientRect();
    /* Centred on the pointer (give or take a pixel), not on the middle of the trigger. */
    await expect(Math.abs((r.left + r.right) / 2 - x)).toBeLessThan(2);
    await expect(r.left).toBeGreaterThanOrEqual(0);
    await expect(r.right).toBeLessThanOrEqual(window.innerWidth);
  },
};

/**
 * The hover delay, side by side. `openDelay={0}` fires on contact and turns a
 * sweep across a toolbar into a strobe; the 300ms default waits for a pause that
 * reads as intent. Neither applies to focus.
 */
export const OpenDelay: Story = {
  name: 'Open delay',
  render: (args) => (
    <div className="flex items-center gap-4 p-12">
      <Tooltip {...args} openDelay={0} content="openDelay = 0 — fires on contact">
        <Button variant="secondary">No delay</Button>
      </Tooltip>
      <Tooltip {...args} content="openDelay = 300 — the default">
        <Button variant="secondary">Default (300ms)</Button>
      </Tooltip>
      <Tooltip {...args} openDelay={1000} content="openDelay = 1000 — too slow to feel wired up">
        <Button variant="secondary">Sluggish (1000ms)</Button>
      </Tooltip>
    </div>
  ),
};

/**
 * Both themes. The bubble is a light card — `surface.elevated` with `text.primary` —
 * so it flips with the theme: 20.17:1 in light, 14.63:1 in dark, both far past AA.
 * Every colour is a semantic token, so the dark theme comes for free via `.dark`.
 */
export const LightAndDark: Story = {
  name: 'Light and dark',
  render: (args) => {
    const set = (
      <div className="flex items-center gap-8 bg-surface-canvas px-24 pt-16 pb-8">
        <Tooltip {...args} defaultOpen content="Reconciled nightly at 02:00 UTC">
          <Button variant="secondary">Top</Button>
        </Tooltip>
        <Tooltip {...args} defaultOpen placement="bottom" content="Ctrl + S">
          <Button>Bottom</Button>
        </Tooltip>
        <Tooltip {...args} defaultOpen placement="right" content="Delete — cannot be undone">
          <IconButton icon="trash" label="Delete deliverable" variant="critical-primary" />
        </Tooltip>
      </div>
    );
    return (
      <div className="grid grid-cols-1 gap-4">
        <div>{set}</div>
        <div className="dark">{set}</div>
      </div>
    );
  },
};

/* The bubble a trigger is described by, and the positioner that shows or hides
   it. Closed is `opacity-0`, never `hidden`, so the bubble stays in the
   accessibility tree — which is why these flows read the class, not visibility. */
const bubbleOf = (trigger: HTMLElement) => {
  const ids = (trigger.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
  const bubble = document.getElementById(ids[ids.length - 1] ?? '');
  if (!bubble) throw new Error('The trigger is not described by a tooltip');
  return bubble;
};
/* The bubble mounts in a portal once the host is found, a beat after first
   render — wait for it before asking whether it is open. */
const described = (trigger: HTMLElement) => waitFor(() => bubbleOf(trigger));
const isOpen = (trigger: HTMLElement) => bubbleOf(trigger).parentElement?.classList.contains('opacity-100');

/**
 * **Flow:** Tab reveals the tooltip at once — no hover delay for focus — and
 * the trigger is described by it. Escape dismisses it without moving focus;
 * Tab on reveals the next one and closes the last; tabbing away closes it.
 */
export const RevealsOnFocus: Story = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div className="flex items-center gap-4 p-16">
      <Tooltip {...args} placement="bottom" content="Reconciled nightly at 02:00 UTC">
        <Button variant="secondary">Last reconciliation</Button>
      </Tooltip>
      <Tooltip {...args} placement="bottom" content="Who reconciled it">
        <IconButton icon="info" label="About reconciliation" variant="secondary" />
      </Tooltip>
      <Button variant="tertiary">No tooltip here</Button>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getByRole('button', { name: 'Last reconciliation' });
    const second = canvas.getByRole('button', { name: 'About reconciliation' });

    await described(first);
    await expect(isOpen(first)).toBe(false);

    /* Focus opens it — immediately, with no hover delay to wait out. */
    await userEvent.tab();
    await expect(first).toHaveFocus();
    await waitFor(() => expect(isOpen(first)).toBe(true), { timeout: 100 });

    /* The association a screen reader follows: role="tooltip", named by id. */
    const bubble = bubbleOf(first);
    await expect(bubble).toHaveAttribute('role', 'tooltip');
    await expect(bubble).toHaveTextContent('Reconciled nightly at 02:00 UTC');
    /* A light card: white `surface.elevated` with `text.primary` — not an inverted bubble. */
    await expect(getComputedStyle(bubble).backgroundColor).toBe('rgb(255, 255, 255)');
    await expect(getComputedStyle(bubble).color).toBe('rgb(2, 6, 23)');
    /* 12 either side, 8 above and below. */
    const pad = getComputedStyle(bubble);
    await expect([pad.paddingLeft, pad.paddingRight, pad.paddingTop, pad.paddingBottom]).toEqual([
      '12px',
      '12px',
      '8px',
      '8px',
    ]);

    /* Escape dismisses it, and focus stays exactly where it was. */
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(isOpen(first)).toBe(false));
    await expect(first).toHaveFocus();

    /* Tab on: the next tooltip opens, the previous one stays shut. */
    await userEvent.tab();
    await expect(second).toHaveFocus();
    await waitFor(() => expect(isOpen(second)).toBe(true));
    await expect(isOpen(first)).toBe(false);

    /* Tab away: nothing is left open behind the user. */
    await userEvent.tab();
    await waitFor(() => expect(isOpen(second)).toBe(false));
  },
};

/**
 * **Flow:** hover waits for the open delay before revealing, the pointer can
 * move onto the bubble without it closing (§1.4.13 "Hoverable"), and leaving
 * closes it.
 */
export const RevealsOnHover: Story = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div className="p-16">
      <Tooltip {...args} placement="right" content="Move the pointer onto this bubble — it stays open.">
        <Button variant="secondary">Hover me</Button>
      </Tooltip>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Hover me' });

    await described(trigger);
    await userEvent.hover(trigger);
    /* Not on contact: the default 300ms delay waits for intent. */
    await expect(isOpen(trigger)).toBe(false);
    await waitFor(() => expect(isOpen(trigger)).toBe(true), { timeout: 1500 });

    /* Onto the bubble itself — still open. */
    await userEvent.hover(bubbleOf(trigger));
    await expect(isOpen(trigger)).toBe(true);

    /* Away — closed. */
    await userEvent.unhover(bubbleOf(trigger));
    await waitFor(() => expect(isOpen(trigger)).toBe(false));
  },
};

/**
 * Inside a scrolling list. The bubble floats above the page, so it is not cut off by the list and
 * does not make the list scroll sideways, even for a trigger on the list's right edge with the
 * bubble opening to the right.
 */
export const InsideAScrollingList: Story = {
  render: (args) => (
    <div
      data-testid="list"
      className="h-24 w-64 overflow-auto rounded-md border border-stroke-default bg-surface-elevated p-2"
    >
      <div className="flex justify-end">
        <Tooltip {...args} placement="right" content="A tooltip on the list's right edge">
          <Button variant="secondary">Right edge</Button>
        </Tooltip>
      </div>
      <div className="h-32" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByTestId('list');
    const trigger = within(canvasElement).getByRole('button', { name: 'Right edge' });
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await described(trigger);
    const bubble = bubbleOf(trigger);
    await waitFor(() => expect(isOpen(trigger)).toBe(true));
    /* No sideways scrolling in the list... */
    await expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
    /* ...and the bubble is not clipped: it extends past the list's right edge. */
    await expect(bubble.getBoundingClientRect().right).toBeGreaterThan(list.getBoundingClientRect().right);
  },
};

/**
 * **Flow:** a toolbar along the top of the screen, its last button flush right. With no room above, the
 * bubble opens below the button; at the right edge it slides left, so none of it is cut off. (Both were
 * drawn off the screen until November 2026.)
 */
export const StaysOnScreen: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true }, controls: { disable: true } },
  render: (args) => (
    <div className="fixed inset-x-0 top-0 flex justify-between p-1">
      <Tooltip {...args} content="Make the selected text bold">
        <IconButton icon="text-b" label="Bold" variant="tertiary" size="sm" />
      </Tooltip>
      <Tooltip {...args} content="Download this Added Value as a PDF">
        <IconButton icon="download-simple" label="Download" variant="tertiary" size="sm" />
      </Tooltip>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bold = canvas.getByRole('button', { name: 'Bold' });
    const download = canvas.getByRole('button', { name: 'Download' });

    /* No room above: it takes the bottom, under the button. */
    await userEvent.tab();
    await expect(bold).toHaveFocus();
    await described(bold);
    await waitFor(() => expect(isOpen(bold)).toBe(true));
    await expect(bubbleOf(bold).parentElement).toHaveAttribute('data-side', 'bottom');
    await expect(bubbleOf(bold).getBoundingClientRect().top).toBeGreaterThanOrEqual(bold.getBoundingClientRect().bottom);

    /* At the right edge it slides left: all of it is on the screen. */
    await userEvent.tab();
    await expect(download).toHaveFocus();
    await waitFor(() => expect(isOpen(download)).toBe(true));
    const box = bubbleOf(download).getBoundingClientRect();
    await expect(box.top).toBeGreaterThanOrEqual(0);
    await expect(box.left).toBeGreaterThanOrEqual(0);
    await expect(box.right).toBeLessThanOrEqual(window.innerWidth);
  },
};

/**
 * `variant="callout"`: for one small piece that brings its own padding, a status tag (the Flow card's status,
 * `HandoffFlowJourney`). 2 all round and a pointer at the trigger, on the side it took (Ali, 7 Dec 2026). Shown open on both
 * of its usual sides.
 */
export const Callout: Story = {
  parameters: { controls: { disable: true } },
  render: (args) => (
    <div className="flex items-center gap-16 px-12 py-16">
      <Tooltip {...args} variant="callout" defaultOpen placement="top" content={<Badge tone="warning" size="sm">Pending</Badge>}>
        <Button variant="secondary">Above</Button>
      </Tooltip>
      <Tooltip {...args} variant="callout" defaultOpen placement="bottom" content={<Badge tone="info" size="sm">In Progress</Badge>}>
        <Button variant="secondary">Below</Button>
      </Tooltip>
    </div>
  ),
};

/**
 * **Flow:** a callout at the right edge of the screen slides left to stay on it, and its pointer still aims at the
 * middle of its trigger, not the middle of the bubble.
 */
export const CalloutPointsAtItsTrigger: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: true }, controls: { disable: true } },
  render: (args) => (
    <div className="fixed inset-x-0 top-16 flex justify-end p-1">
      <Tooltip {...args} variant="callout" content={<Badge tone="warning" size="sm">Waiting for the release window</Badge>}>
        <IconButton icon="download-simple" label="Download" variant="tertiary" size="sm" />
      </Tooltip>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const download = within(canvasElement).getByRole('button', { name: 'Download' });
    await userEvent.tab();
    await expect(download).toHaveFocus();
    await described(download);
    await waitFor(() => expect(isOpen(download)).toBe(true));
    const bubble = bubbleOf(download);
    const box = bubble.getBoundingClientRect();
    const trigger = download.getBoundingClientRect();
    /* It slid: its middle is left of the trigger's. */
    await expect(box.right).toBeLessThanOrEqual(window.innerWidth);
    await expect(box.left + box.width / 2).toBeLessThan(trigger.left + trigger.width / 2);
    /* The pointer is hidden from assistive tech, and its middle is the trigger's. */
    const tip = bubble.querySelector('[aria-hidden="true"]') as HTMLElement;
    const at = tip.getBoundingClientRect();
    await waitFor(() => expect(Math.abs(at.left + at.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(0.5));
    /* Below the bubble, above the trigger. */
    await expect(at.top).toBeGreaterThan(box.top);
    await expect(at.bottom).toBeLessThanOrEqual(trigger.top);
  },
};
