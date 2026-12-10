import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { Button } from '../../atoms/button';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import { ViewCyclesModal, type ViewCyclesCycle } from './ViewCyclesModal';

/* Two-week cycles from Monday 22 December 2025, C22 onwards, as Figma's year draws them. */
const CYCLES: ViewCyclesCycle[] = Array.from({ length: 30 }, (_, i) => {
  const start = new Date(2025, 11, 22 + i * 14);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 13);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { value: `c${22 + i}`, code: `C${22 + i}`, start: iso(start), end: iso(end) };
});

/* Today is in C47 (7–20 December 2026), as in Figma's review frame. */
const TODAY = '2026-12-09';

const meta = {
  title: 'Patterns/ViewCyclesModal',
  component: ViewCyclesModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'The View Cycles selector the Planning page’s button opens: a year of months, each listing its cycles beside ' +
          'their weeks, in the date picker’s look. Pick as many as you like; Refresh, Clear, Cancel and Apply. ' +
          'Apply works with nothing picked.',
      },
    },
  },
  args: { open: true, onClose: fn(), onApply: fn(), onRefresh: fn(), cycles: CYCLES, today: TODAY },
} satisfies Meta<typeof ViewCyclesModal>;

export default meta;
type Story = StoryObj<typeof meta>;

const dialog = () => screen.findByRole('dialog', { name: 'View Cycles' });

/** On open: the cycle running today (C47) is marked Now and picked. */
export const OnOpen: Story = {
  play: async ({ args }) => {
    const d = within(await dialog());
    await expect(d.getByRole('button', { name: /^C47,.*current cycle/ })).toHaveAttribute('aria-pressed', 'true');
    for (const part of d.getAllByRole('button', { name: /^C46,/ })) await expect(part).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(d.getByRole('button', { name: 'Apply' }));
    await expect(args.onApply).toHaveBeenCalledWith(['c47']);
  },
};

/** Several picked. C29 and C33 each span two months and show in both; picking either part picks both. */
export const SeveralPicked: Story = {
  args: { selected: ['c29', 'c33', 'c47'] },
  play: async ({ args }) => {
    const d = within(await dialog());
    const c29 = d.getAllByRole('button', { name: /^C29,/ });
    await expect(c29).toHaveLength(2);
    for (const part of c29) await expect(part).toHaveAttribute('aria-pressed', 'true');
    /* Unpick it from April's part: March's part goes with it. */
    await userEvent.click(c29[1]!);
    for (const part of d.getAllByRole('button', { name: /^C29,/ })) await expect(part).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(d.getByRole('button', { name: 'Apply' }));
    await expect(args.onApply).toHaveBeenCalledWith(['c33', 'c47']);
  },
};

/** Nothing picked (after Clear): Apply still works and hands back `[]`. Planning then shows "No cycle selected". */
export const NothingPicked: Story = {
  play: async ({ args }) => {
    const d = within(await dialog());
    await userEvent.click(d.getByRole('button', { name: 'Clear' }));
    await expect(d.getByRole('button', { name: /^C47,/ })).toHaveAttribute('aria-pressed', 'false');
    await expect(d.getByRole('button', { name: 'Apply' })).toBeEnabled();
    await userEvent.click(d.getByRole('button', { name: 'Apply' }));
    await expect(args.onApply).toHaveBeenCalledWith([]);
  },
};

/** The arrows change the year, and picks in other years are kept. They stop where the cycles stop. */
export const ChangingTheYear: Story = {
  play: async ({ args }) => {
    const d = within(await dialog());
    await userEvent.click(d.getAllByRole('button', { name: /^C48,/ })[0]!);
    await userEvent.click(d.getByRole('button', { name: 'Next year' }));
    await expect(d.getByRole('group', { name: 'January 2027' })).toBeVisible();
    await expect(d.getByRole('button', { name: 'Next year' })).toBeDisabled();
    await userEvent.click(d.getByRole('button', { name: /^C51,/ }));
    await userEvent.click(d.getByRole('button', { name: 'Apply' }));
    await expect(args.onApply).toHaveBeenCalledWith(['c47', 'c48', 'c51']);
  },
};

/** Refresh asks the page to reload the cycles shown; `refreshing` spins it. Without `onRefresh` there is no Refresh. */
export const Refreshing: Story = {
  args: { refreshing: true },
  play: async ({ args }) => {
    const d = within(await dialog());
    await expect(d.getByRole('button', { name: 'Refresh cycles' })).toBeVisible();
    await expect(args.onRefresh).not.toHaveBeenCalled();
  },
};

/** Cancel closes without applying anything. */
export const CancelChangesNothing: Story = {
  play: async ({ args }) => {
    const d = within(await dialog());
    await userEvent.click(d.getAllByRole('button', { name: /^C46,/ })[0]!);
    await userEvent.click(d.getByRole('button', { name: 'Cancel' }));
    await expect(args.onClose).toHaveBeenCalled();
    await expect(args.onApply).not.toHaveBeenCalled();
  },
};

export const DarkTheme: Story = { globals: { theme: 'dark' } };

/** Opened from a button, as Planning does: focus goes back to the button when it closes. */
export const FromTheButton: Story = {
  args: { open: false },
  render: (args) => {
    const [open, setOpen] = React.useState(false);
    const [shown, setShown] = React.useState<string[] | undefined>(undefined);
    return (
      <div className="p-6">
        <Button onClick={() => setOpen(true)}>View Cycles</Button>
        <ViewCyclesModal
          {...args}
          open={open}
          selected={shown}
          onClose={() => setOpen(false)}
          onApply={(ids) => {
            args.onApply(ids);
            setShown(ids);
            setOpen(false);
          }}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const trigger = c.getByRole('button', { name: 'View Cycles' });
    await userEvent.click(trigger);
    const d = within(await dialog());
    await userEvent.click(d.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};
