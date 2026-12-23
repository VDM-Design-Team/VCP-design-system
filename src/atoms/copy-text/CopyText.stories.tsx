import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { CopyText } from './CopyText';

/* Stand in for the clipboard so the stories don't depend on browser permissions. */
const fakeClipboard = (ok = true) => {
  const written: string[] = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (t: string) => {
        if (!ok) throw new Error('denied');
        written.push(t);
      },
    },
  });
  return written;
};

const meta = {
  title: 'Atoms/CopyText',
  component: CopyText,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A value you copy far more often than you follow: a reference number, an id, an email. It underlines on hover; a click copies `text` and shows a ' +
          '"Copied" bubble for 800ms, and says "Copied" to a screen reader. See docs/copy-text.md.',
      },
    },
  },
  args: { text: 'VCP-12345', onCopy: fn() },
  decorators: [
    (Story) => (
      <div className="p-12">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CopyText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The reference as it reads in a table: 14 regular, `text.tertiary`. */
export const Default: Story = {};

/** A click copies, shows the bubble (Tooltip's light card and edge) and says "Copied" in a live region. */
export const Copied: Story = {
  play: async ({ canvasElement, args }) => {
    const written = fakeClipboard();
    const button = within(canvasElement).getByRole('button', { name: 'VCP-12345' });
    await userEvent.click(button);
    await waitFor(() => expect(within(canvasElement).getByRole('status')).toHaveTextContent('Copied'));
    await expect(written).toEqual(['VCP-12345']);
    await expect(args.onCopy).toHaveBeenCalledWith('VCP-12345');
  },
};

/** Visible text and copied text can differ: the cell shows a short form, the clipboard gets the whole value. */
export const DifferentVisibleText: Story = {
  args: { text: 'https://vcp.example/av/VCP-12345', children: 'VCP-12345', copiedLabel: 'Link copied' },
  play: async ({ canvasElement }) => {
    const written = fakeClipboard();
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'VCP-12345' }));
    await waitFor(() => expect(within(canvasElement).getByRole('status')).toHaveTextContent('Link copied'));
    await expect(written).toEqual(['https://vcp.example/av/VCP-12345']);
  },
};

/** No clipboard (an insecure page, or permission denied): it says nothing rather than claim a copy that didn't happen. */
export const ClipboardUnavailable: Story = {
  play: async ({ canvasElement, args }) => {
    fakeClipboard(false);
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'VCP-12345' }));
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('');
    await expect(args.onCopy).not.toHaveBeenCalled();
  },
};

/** Keyboard: Enter and Space both copy, with the standard focus ring. */
export const Keyboard: Story = {
  play: async ({ canvasElement }) => {
    const written = fakeClipboard();
    await userEvent.tab();
    await expect(within(canvasElement).getByRole('button', { name: 'VCP-12345' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(written).toEqual(['VCP-12345']));
  },
};

export const DarkTheme: Story = { globals: { theme: 'dark' } };
