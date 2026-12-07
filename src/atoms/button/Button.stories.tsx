import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, userEvent, within } from 'storybook/test';
import { Button } from './Button';

const meta = {
  title: 'Atoms/Button',
  component: Button,
  parameters: {
    docs: {
      description: {
        component:
          'The primary interactive control. Use `primary` for the single most important action ' +
          'on a screen, `secondary` for supporting actions, `tertiary` inside dense toolbars, and ' +
          '`critical-primary` only for destructive, irreversible actions.',
      },
    },
  },
  args: { children: 'Continue' },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'neutral', 'tertiary', 'neutral-tertiary', 'critical-primary', 'critical-secondary', 'critical-tertiary', 'link'],
    },
    size: { control: 'radio', options: ['sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Tertiary: Story = { args: { variant: 'tertiary' } };
/** Outlined, but grey — the Cancel beside a destructive answer. */
export const Neutral: Story = { args: { variant: 'neutral', children: 'Cancel' } };
/** A toolbar's actions as text in the neutral palette: controls, not calls to action (the ghost `tertiary` is the brand blue). */
export const NeutralTertiary: Story = {
  args: { variant: 'neutral-tertiary', children: 'Status' },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Status' });
    await expect(button.className).toContain('neutral-textual-content');
    await expect(button.className).not.toContain('action-tertiary');
  },
};

export const CriticalPrimary: Story = { args: { variant: 'critical-primary', children: 'Delete account' } };
/** Outlined in red: a destructive action that is not the page's main one (a domain's page: **Deactivate domain**, which asks first). */
export const CriticalSecondary: Story = {
  args: { variant: 'critical-secondary', children: 'Deactivate domain' },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Deactivate domain' });
    await expect(button.className).toContain('border-accent-critical-outline-border-default');
    await expect(button.className).toContain('text-accent-critical-outline-content-default');
  },
};
/** Red text, no fill: a destructive answer beside quieter ones (Figma's AV edit page: Discard, Save as Draft, Submit). */
export const CriticalTertiary: Story = {
  args: { variant: 'critical-tertiary', children: 'Discard' },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Discard' });
    /* The label clears 4.5:1 on the page: red-700 on white is about 6.5:1. */
    await expect(button.className).toContain('text-accent-critical-outline-content-hover');
  },
};
export const Link: Story = { args: { variant: 'link', children: 'Learn more' } };

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-sm">
      <Button {...args} size="sm">Small</Button>
      <Button {...args} size="md">Medium</Button>
      <Button {...args} size="lg">Large</Button>
    </div>
  ),
};

export const States: Story = {
  render: (args) => (
    <div className="flex items-center gap-sm">
      <Button {...args}>Default</Button>
      <Button {...args} loading>Loading</Button>
      <Button {...args} disabled>Disabled</Button>
    </div>
  ),
};

/**
 * **A loading button keeps focus.** It looks disabled and ignores presses, but it is `aria-disabled` rather than
 * `disabled`, so the person who pressed Save is not dropped onto the page while it saves. Here Save loads for a moment:
 * pressing it again (Enter, Space or a click) does nothing, and focus never leaves it.
 */
export const LoadingKeepsFocus: Story = {
  render: function Render(args) {
    const [loading, setLoading] = React.useState(false);
    const [saves, setSaves] = React.useState(0);
    return (
      <div className="flex items-center gap-4">
        <Button
          {...args}
          loading={loading}
          onClick={() => {
            setSaves((n) => n + 1);
            setLoading(true);
            window.setTimeout(() => setLoading(false), 1500);
          }}
        >
          Save
        </Button>
        <span className="text-body-sm-medium text-text-primary">Saved {saves} time{saves === 1 ? '' : 's'}</span>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const save = canvas.getByRole('button', { name: 'Save' });
    save.focus();
    await userEvent.keyboard('{Enter}');

    await expect(save).toHaveAttribute('aria-busy', 'true');
    await expect(save).toHaveAttribute('aria-disabled', 'true');
    await expect(save).not.toBeDisabled();
    await expect(save).toHaveFocus();

    /* Pressed again while it loads: nothing happens. (`fireEvent`, because a loading button takes no pointer events.) */
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    fireEvent.click(save);
    await expect(canvas.getByText('Saved 1 time')).toBeInTheDocument();
    await expect(save).toHaveFocus();
  },
};

/**
 * **`aria-disabled` ignores presses too**, from the keyboard as well as the mouse. Pass it instead of `disabled` when the
 * button must keep focus as it stops applying (a pager's Next at the last step). Here Next stops at step 3: pressing it
 * again (Enter, Space or a click) does nothing, though its `onClick` does not check, and focus never leaves it.
 */
export const AriaDisabledIgnoresPresses: Story = {
  render: function Render(args) {
    const [step, setStep] = React.useState(1);
    return (
      <div className="flex items-center gap-4">
        <Button {...args} aria-disabled={step >= 3 || undefined} onClick={() => setStep((n) => n + 1)}>
          Next
        </Button>
        <span className="text-body-sm-medium text-text-primary">Step {step} of 3</span>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const next = canvas.getByRole('button', { name: 'Next' });
    next.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(canvas.getByText('Step 3 of 3')).toBeInTheDocument();
    await expect(next).toHaveAttribute('aria-disabled', 'true');
    await expect(next).not.toBeDisabled();

    /* Pressed again at the end: nothing happens. (`fireEvent`, because an `aria-disabled` button takes no pointer events.) */
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    fireEvent.click(next);
    await expect(canvas.getByText('Step 3 of 3')).toBeInTheDocument();
    await expect(next).toHaveFocus();
  },
};

const rgb = (value: string) => (value.match(/[\d.]+/g) ?? []).slice(0, 4).map(Number);
const luminance = ([r, g, b]: number[]) => {
  const f = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * The filled variants in both themes. The label holds 4.5:1 at rest, hovered and pressed. The
 * test reads the hover and pressed colours from the classes each button renders. (Dark primary
 * used to darken its fill under dark text: 3.26:1 hovered, 2.23:1 pressed.)
 */
export const FilledTextContrast: Story = {
  name: 'Filled text contrast, both themes',
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    /* The full height, so the dark half reaches the foot of the page like the light one. */
    <div className="grid min-h-screen grid-cols-1 sm:grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined} data-theme-case={isDark ? 'dark' : 'light'}>
          <div className="flex h-full flex-wrap items-center gap-2 bg-surface-canvas p-8">
            {(['primary', 'critical-primary'] as const).map((variant) => (
              <Button key={variant} variant={variant} data-case={variant}>
                {variant}
              </Button>
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const under4_5to1: string[] = [];
    for (const button of Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-case]'))) {
      const theme = button.closest('[data-theme-case]')!.getAttribute('data-theme-case');
      const style = getComputedStyle(button);
      /* The colour a `hover:` or `active:` class on the button resolves to here, or undefined. */
      const state = (prefix: string) => {
        const token = button.className.split(/\s+/).find((c) => c.startsWith(prefix))?.slice(prefix.length);
        if (!token) return undefined;
        const probe = document.createElement('span');
        probe.style.color = `var(--color-${token})`;
        button.append(probe);
        const value = rgb(getComputedStyle(probe).color);
        probe.remove();
        return value;
      };
      const ink = rgb(style.color);
      const fill = rgb(style.backgroundColor);
      for (const [name, fg, bg] of [
        ['at rest', ink, fill],
        /* A filled button always changes its fill; a missing class would test the rest fill twice. */
        ['hovered', state('hover:text-') ?? ink, state('hover:bg-')],
        ['pressed', state('active:text-') ?? ink, state('active:bg-')],
      ] as const) {
        if (!bg) under4_5to1.push(`${theme} ${button.dataset.case}, ${name}: no fill class`);
        else if (contrast(fg, bg) < 4.5)
          under4_5to1.push(`${theme} ${button.dataset.case}, ${name}: ${contrast(fg, bg).toFixed(2)}:1`);
      }
    }
    await expect(under4_5to1).toEqual([]);
  },
};

/**
 * `critical-secondary` in both themes, on the page (`surface.canvas`) and on a card (`surface.elevated`). Its fill is clear at
 * rest, so the label is held to 4.5:1 and the edge to 3:1 against what the button sits on; hovered and pressed, the label is
 * held to 4.5:1 against the tint the button takes, and the edge to 3:1 against what it sits on. The colours are read from the
 * classes the button renders.
 */
export const CriticalSecondaryContrast: Story = {
  name: 'Critical secondary contrast, both themes',
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <div className="grid min-h-screen grid-cols-1 sm:grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined} data-theme-case={isDark ? 'dark' : 'light'}>
          {(['bg-surface-canvas', 'bg-surface-elevated'] as const).map((surface) => (
            <div key={surface} className={`flex items-center gap-2 p-8 ${surface}`} data-surface={surface}>
              <Button variant="critical-secondary" data-case="critical-secondary">
                Deactivate domain
              </Button>
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const failures: string[] = [];
    for (const button of Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-case]'))) {
      const surface = button.closest('[data-surface]')!;
      const where = `${button.closest('[data-theme-case]')!.getAttribute('data-theme-case')} on ${surface.getAttribute('data-surface')}`;
      const behind = rgb(getComputedStyle(surface).backgroundColor);
      /* The colour a `hover:` or `active:` class on the button resolves to here, or undefined. */
      const state = (prefix: string) => {
        const token = button.className.split(/\s+/).find((c) => c.startsWith(prefix))?.slice(prefix.length);
        if (!token) return undefined;
        const probe = document.createElement('span');
        probe.style.color = `var(--color-${token})`;
        button.append(probe);
        const value = rgb(getComputedStyle(probe).color);
        probe.remove();
        return value;
      };
      const style = getComputedStyle(button);
      const checks: [string, number[] | undefined, number[] | undefined, number][] = [
        ['label at rest', rgb(style.color), behind, 4.5],
        ['edge at rest', rgb(style.borderTopColor), behind, 3],
        ['label hovered', state('hover:text-'), state('hover:bg-'), 4.5],
        ['edge hovered', state('hover:border-'), behind, 3],
        ['label pressed', state('active:text-'), state('active:bg-'), 4.5],
        ['edge pressed', state('active:border-'), behind, 3],
      ];
      for (const [name, fg, bg, min] of checks) {
        if (!fg || !bg) failures.push(`${where}, ${name}: no class`);
        else if (contrast(fg, bg) < min) failures.push(`${where}, ${name}: ${contrast(fg, bg).toFixed(2)}:1`);
      }
    }
    await expect(failures).toEqual([]);
  },
};
