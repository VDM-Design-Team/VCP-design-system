import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, screen, userEvent, waitFor, within } from 'storybook/test';
import { MIN_ACTION_TOAST_DURATION, Toast, type ToastTone } from './Toast';
import { ToastProvider, ToastViewport, useToast } from './ToastProvider';
import {
  bulkUpdated,
  changesNotSaved,
  changesSaved,
  discarded,
  missingInput,
  undoDeletion,
  unavailableAssignee,
} from './recipes';
import { Button } from '../../atoms/button';
import { Input } from '../../atoms/input';
import { Field } from '../field';
import { Modal } from '../modal';

const TONES: ToastTone[] = ['info', 'success', 'warning', 'critical'];

const meta = {
  title: 'Components/Feedback/Toast',
  component: Toast,
  parameters: {
    docs: {
      description: {
        component:
          'A **transient** message that appears, says one thing, and goes away. A Toast ' +
          'interrupts nothing: it takes no focus, blocks nothing, and the user is never ' +
          'required to deal with it. Compare `Banner` — persistent, sits in the layout, ' +
          'stays until dismissed or until the condition clears.\n\n' +
          '**The `Toast` element carries no live region.** The role lives on ' +
          '`ToastViewport`, which is mounted with the app and is empty until a toast ' +
          'arrives — a region inserted alongside its first message is announced late or ' +
          'not at all. Raise toasts through `ToastProvider` / `useToast()` and this is ' +
          'handled for you; the hook throws if the provider is missing.',
      },
    },
  },
  args: {
    tone: 'info',
    title: 'Draft saved',
    children: 'Your changes are safe. Nothing else to do.',
    showIcon: true,
  },
  argTypes: {
    tone: { control: 'select', options: TONES },
    showIcon: {
      control: 'boolean',
      name: 'icon',
      description: 'Shows the tone glyph. Off, the tone word is still announced in hidden text.',
    },
    duration: { control: false },
    onDismiss: { control: false },
    onAction: { control: false },
    onPauseChange: { control: false },
  },
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Storybook-only switches — **not Toast props**. A Toast shows an action by being
 * given an `actionLabel` and a dismiss button by being given `onDismiss`; the
 * story turns these toggles into exactly that, or their absence. A blank `title`
 * or message (an empty control) leaves nothing behind either.
 */
type PlaygroundArgs = React.ComponentProps<typeof Toast> & {
  withAction?: boolean;
  withDismiss?: boolean;
};

export const Default: StoryObj<PlaygroundArgs> = {
  args: { withAction: false, withDismiss: false, actionLabel: 'Undo' },
  argTypes: {
    withAction: { control: 'boolean', name: 'action button', table: { disable: true } },
    withDismiss: { control: 'boolean', name: 'dismiss button', table: { disable: true } },
  },
  render: (storyArgs: PlaygroundArgs) => {
    const { withAction, withDismiss, actionLabel, ...args } = storyArgs;
    return (
      <Toast
        {...args}
        actionLabel={withAction ? actionLabel : undefined}
        onAction={withAction ? () => {} : undefined}
        onDismiss={withDismiss ? () => {} : undefined}
      />
    );
  },
};

/**
 * An empty part renders nothing. A blank `title`, message or `actionLabel` (an
 * empty string, `false`) leaves no empty line, description box or button holding
 * space.
 */
export const EmptyPartsRenderNothing: Story = {
  args: { title: 'Only a title', children: '', actionLabel: '' },
  play: async ({ canvasElement }) => {
    const toast = canvasElement.querySelector('[data-tone]') as HTMLElement;
    await expect(toast.querySelectorAll('p')).toHaveLength(1);
    /* The text block holds just the title: no empty description div under it. */
    await expect((toast.querySelector('p') as HTMLElement).parentElement?.children).toHaveLength(1);
    await expect(toast.querySelector('button')).toBeNull();
  },
};

/**
 * Four tones, four `accent.*` families — and four different glyph *shapes*, so
 * the tone survives greyscale, a colour vision deficiency, and a screenshot.
 * Each glyph also carries the tone as its accessible name ("Error", "Warning"),
 * so it survives into the announcement too. Colour is never the only signal.
 */
export const Tones: Story = {
  render: (args) => (
    <div className="flex flex-col gap-3">
      <Toast {...args} tone="info" title="Export queued">
        You will get a link when it finishes.
      </Toast>
      <Toast {...args} tone="success" title="Deliverable accepted">
        Moved to Confirmed prod.
      </Toast>
      <Toast {...args} tone="warning" title="Evidence is out of date">
        Last refreshed 41 days ago.
      </Toast>
      <Toast {...args} tone="critical" title="Save failed">
        We could not reach the server. Nothing was lost.
      </Toast>
    </div>
  ),
};

/**
 * A Toast with an action **does not auto-dismiss** on the default or any short
 * `duration`. Racing a countdown to reach a control fails WCAG 2.2.1, so the
 * component ignores the timer once `actionLabel` is present — note the absence
 * of `data-duration` on the element — unless the `duration` is at least
 * `MIN_ACTION_TOAST_DURATION` (15s), the "Undo" snackbar: see `UndoSnackbar`.
 *
 * The action is a real `Button` rendered by the component, not a slot, so its
 * size and variant stay as the design draws them: small, outlined, top-aligned
 * beside the close control.
 */
export const WithAction: Story = {
  args: {
    tone: 'critical',
    title: 'Upload failed',
    children: 'evidence-q3.pdf did not finish uploading.',
    actionLabel: 'Retry',
    onAction: () => {},
    duration: 4000,
    onDismiss: () => {},
    dismissLabel: 'Dismiss the upload failure',
  },
};

/**
 * `onDismiss` renders the close control. It is an `IconButton`, so it already
 * requires a name — and the name defaults to `Dismiss: <title>` rather than a
 * bare "Close", which says nothing in a list of controls.
 *
 * The target is 40 square. Negative margins pull it into the toast's padding so
 * the box stays compact without shrinking the hit area.
 */
export const Dismissible: Story = {
  args: { onDismiss: () => {} },
  render: (args) => (
    <div className="flex flex-col gap-3">
      {TONES.map((tone) => (
        <Toast {...args} key={tone} tone={tone} title={`Dismissible ${tone} toast`}>
          The close button is named after the message, not after the gesture.
        </Toast>
      ))}
    </div>
  ),
};

/**
 * **WCAG 2.2.1, demonstrated.** The toast below is on an eight-second timer.
 * Hover it, or tab into its close button, and the countdown stops; leave and it
 * resumes *with the time that was left* rather than starting over. Switching to
 * another browser tab pauses it too.
 *
 * The readout is driven by the component's own `onPauseChange`, so what you see
 * is the component's real state — the toast also reports it as `data-paused` on
 * the element.
 */
/**
 * The timer bar the design draws, running the same countdown the toast
 * already had. Hover the toast and the bar freezes with the timer; move away
 * and it spends what was banked, so hovering extends rather than restarts.
 */
export const AutoDismissPausesOnHover: Story = {
  parameters: { controls: { disable: true } },
  render: function AutoDismissDemo() {
    const DURATION = 8000;
    const [visible, setVisible] = React.useState(true);
    const [paused, setPaused] = React.useState(false);
    const [remaining, setRemaining] = React.useState(DURATION);

    React.useEffect(() => {
      if (!visible || paused) return;
      const id = window.setInterval(
        () => setRemaining((value) => Math.max(0, value - 100)),
        100,
      );
      return () => window.clearInterval(id);
    }, [visible, paused]);

    const restart = () => {
      setRemaining(DURATION);
      setPaused(false);
      setVisible(true);
    };

    return (
      <div className="flex w-full max-w-sm flex-col gap-4">
        <div className="flex items-center gap-3 text-label-sm-medium text-text-secondary">
          <span data-testid="toast-timer-readout">
            {visible ? `${(remaining / 1000).toFixed(1)}s left` : 'dismissed'}
          </span>
          <span
            data-testid="toast-pause-readout"
            className={
              paused
                ? 'text-accent-warning-outline-content-default'
                : 'text-accent-success-outline-content-default'
            }
          >
            {paused ? 'PAUSED — hover or focus is holding the timer' : 'running'}
          </span>
        </div>

        {visible ? (
          <Toast
            tone="success"
            title="Deliverable submitted"
            duration={DURATION}
            onDismiss={() => setVisible(false)}
            dismissLabel="Dismiss the submission confirmation"
            onPauseChange={setPaused}
          >
            Hover me, or tab to the close button, and the countdown stops.
          </Toast>
        ) : (
          <Button variant="secondary" onClick={restart}>
            Show it again
          </Button>
        )}
      </div>
    );
  },
};

/**
 * Several at once, top right, oldest at the top. The two live regions still keep `critical` apart from the
 * rest for a screen reader: errors go to the assertive region, everything else to the polite one, so a
 * confirmation never interrupts and an error never waits its turn. On screen they share one stack, in the
 * order they arrived.
 */
export const Stacked: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <div className="min-h-96 bg-surface-canvas p-8">
      <ToastViewport
        toasts={[
          { id: '1', tone: 'info', title: 'Export queued', description: 'Two files.' },
          {
            id: '2',
            tone: 'success',
            title: 'Deliverable accepted',
            description: 'Moved to Confirmed prod.',
          },
          {
            id: '3',
            tone: 'warning',
            title: 'Evidence is out of date',
            description: 'Last refreshed 41 days ago.',
          },
          {
            id: '4',
            tone: 'critical',
            title: 'Save failed',
            description: 'We could not reach the server.',
            duration: null,
          },
        ]}
        onDismiss={() => {}}
      />
    </div>
  ),
};

/**
 * With a title and no message there is one line of text, so the row is centred:
 * the glyph, the title, the action and the X share a midline. (Top-aligned, the
 * title sat at the top with the taller X visibly lower.) With both a title and a
 * message the controls stay on the first line, as the design draws it.
 */
/**
 * The glyph is optional (`showIcon={false}`), for an `info` toast whose tone is not
 * the message: a pointer to something, with an action. The words, the action and the
 * dismiss control stay, and the tone word is announced from hidden text. Never for
 * `warning` or `critical`: the card is neutral, so the glyph is where the tone is seen.
 */
export const WithoutIcon: Story = {
  args: {
    showIcon: false,
    title: 'Linked case: Hand off several',
    children: 'AV-09.handoff',
    actionLabel: 'Start',
    onAction: fn(),
    onDismiss: fn(),
  },
  play: async ({ canvasElement }) => {
    const toast = canvasElement.querySelector('[data-tone]') as HTMLElement;
    /* No tone glyph: the only svg left is the dismiss X's. */
    await expect(toast.querySelectorAll('svg')).toHaveLength(1);
    await expect(toast.querySelector('.sr-only')).toHaveTextContent('Information:');
    await expect(within(toast).getByRole('button', { name: 'Start' })).toBeVisible();
  },
};

/**
 * Raised through `toast({ showIcon: false })`, the option reaches the Toast.
 */
export const WithoutIconThroughProvider: Story = {
  render: () => {
    const Raise = () => {
      const { toast } = useToast();
      return (
        <Button onClick={() => toast({ title: 'Linked case: Hand off several', showIcon: false })}>
          Raise
        </Button>
      );
    };
    return (
      <ToastProvider>
        <Raise />
      </ToastProvider>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Raise' }));
    const toast = await waitFor(() => {
      const el = document.querySelector('[data-tone]') as HTMLElement | null;
      if (!el) throw new Error('no toast yet');
      return el;
    });
    await expect(toast.querySelectorAll('svg')).toHaveLength(1);
    await expect(toast.querySelector('.sr-only')).toHaveTextContent('Information:');
  },
};

export const TitleOnlyIsCentred: Story = {
  /* The default args carry a message; this story is about having none. */
  args: { children: undefined },
  render: (args) => (
    <div className="flex flex-col items-start gap-3">
      <Toast {...args} tone="success" title="Draft saved" onDismiss={() => {}} />
      <Toast
        {...args}
        tone="critical"
        title="Upload failed"
        actionLabel="Retry"
        onAction={() => {}}
        onDismiss={() => {}}
      />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const mid = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2;
    };
    for (const toast of Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-tone]'))) {
      const glyph = toast.querySelector('svg') as SVGElement;
      const text = toast.querySelector('p') as HTMLElement;
      const close = within(toast).getByRole('button', { name: /^Dismiss/ });
      await expect(Math.abs(mid(glyph) - mid(text))).toBeLessThan(1);
      await expect(Math.abs(mid(close) - mid(text))).toBeLessThan(1);
    }
  },
};

/**
 * Toasts hug their content, so a short one is narrower than the column the stack
 * lives in. The stack packs against the edge it is anchored to — flush right for
 * the right positions, centred for the centred ones — so mixed widths line up
 * instead of sitting ragged at the column's left. The play test measures it.
 */
export const MixedWidthsAlign: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => {
    const toasts = [
      { id: '1', tone: 'success' as const, title: 'Saved' },
      {
        id: '2',
        tone: 'info' as const,
        title: 'Export queued',
        description: 'Two files will be ready in a few minutes.',
      },
      { id: '3', tone: 'warning' as const, title: 'Out of date' },
    ];
    return (
      <div className="min-h-96 bg-surface-canvas">
        <div data-testid="right">
          <ToastViewport position="top-right" toasts={toasts} onDismiss={() => {}} />
        </div>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const toasts = Array.from(
      within(canvasElement).getByTestId('right').querySelectorAll<HTMLElement>('[data-tone]'),
    );
    await expect(toasts).toHaveLength(3);
    const rights = toasts.map((t) => Math.round(t.getBoundingClientRect().right));
    /* Every toast ends at the same x — flush right — though their widths differ. */
    await expect(new Set(rights).size).toBe(1);
    const widths = toasts.map((t) => Math.round(t.getBoundingClientRect().width));
    await expect(new Set(widths).size).toBeGreaterThan(1);
  },
};

/**
 * The supported path end to end. `ToastProvider` renders your app, then the
 * viewport — so both live regions are in the page before anything is raised,
 * and the viewport sits *after* the content in the DOM, which is why a keyboard
 * user reaches the close button after the page rather than being dropped into
 * it. Focus is never moved to a toast.
 *
 * Inspect the DOM before pressing anything: the two regions are already there
 * and empty. That is the entire design.
 */
export const WithProvider: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <ToastProvider>
      <div className="flex min-h-96 flex-col gap-4 bg-surface-canvas p-8">
        <p className="text-body-sm-regular text-text-secondary">
          The polite and assertive regions are already in the DOM, empty, below this
          content.
        </p>
        <ToastTriggers />
      </div>
    </ToastProvider>
  ),
};

function ToastTriggers() {
  const { toast, dismissAll } = useToast();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          toast({ tone: 'success', title: 'Draft saved', description: 'Nothing to do.' })
        }
      >
        Polite toast
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          toast({
            tone: 'critical',
            title: 'Save failed',
            description: 'We could not reach the server.',
            actionLabel: 'Retry',
            onAction: () => {},
            dismissLabel: 'Dismiss the save failure',
          })
        }
      >
        Assertive toast, with an action
      </Button>
      <Button variant="tertiary" size="sm" onClick={dismissAll}>
        Dismiss all
      </Button>
    </div>
  );
}

/**
 * A toast raised while a dialog is open sits **above the dialog's scrim**, not under
 * it, and still works: a blocked Confirm's toast ("Assignee unavailable") has to be
 * readable while the dialog stays open, and its ✕ has to close the toast, not the
 * dialog. The viewport is `z-60`, the backdrop `z-50`, and the viewport lives at the
 * end of `<body>`, outside what the open dialog makes inert.
 */
export const AboveADialog: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <ToastProvider>
      <DialogWithToast />
    </ToastProvider>
  ),
  play: async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    const title = await screen.findByText('Assignee unavailable');
    /* The fixed layers each sits in: the toast stack, and the dialog's backdrop. */
    const layer = (el: Element) => {
      let node: Element | null = el;
      while (node && getComputedStyle(node).position !== 'fixed') node = node.parentElement;
      return node as HTMLElement;
    };
    const stack = layer(title);
    const backdrop = layer(screen.getByRole('dialog'));
    await expect(stack).not.toBe(backdrop);
    await expect(Number(getComputedStyle(stack).zIndex)).toBeGreaterThan(Number(getComputedStyle(backdrop).zIndex));

    /* Above is not enough: the toast must not be inert. A test click is dispatched
       straight to its target, so it would "work" even on an inert ✕; ask the browser
       what a real pointer would hit instead. Inert, that is the dialog's backdrop. */
    const close = screen.getByRole('button', { name: 'Dismiss: Assignee unavailable' });
    await expect(close.closest('[inert]')).toBeNull();
    /* Asked once the toast has finished arriving (its row grows open for 200 ms). */
    await waitFor(() => {
      const box = close.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      expect(close.contains(hit)).toBe(true);
    });

    /* And its ✕ closes the toast, not the dialog. */
    await userEvent.click(close);
    await waitFor(() => expect(screen.queryByText('Assignee unavailable')).not.toBeInTheDocument());
    await expect(screen.getByRole('dialog')).toBeVisible();
  },
};

function DialogWithToast() {
  const { toast } = useToast();
  /* It closes for real, as a product's dialog does, so a click that falls through to the backdrop would show. */
  const [open, setOpen] = React.useState(true);
  return (
    <div className="min-h-96 bg-surface-canvas p-8">
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add required details"
        footer={
          <Button
            onClick={() =>
              toast(
                unavailableAssignee({
                  description: 'Noah Foster is unavailable during the chosen dates. Please change the dates or remove this assignee before submitting.',
                }),
              )
            }
          >
            Confirm
          </Button>
        }
      >
        <p className="text-body-md-regular text-text-primary">Confirm raises a toast while this dialog stays open.</p>
      </Modal>
    </div>
  );
}

/**
 * Every colour is a semantic token, so dark comes for free: the card is
 * `surface.elevated`, and only the glyph and the timer bar carry the tone.
 */
export const LightAndDark: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <div className="grid grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined}>
          <div className="flex min-h-96 flex-col gap-3 bg-surface-canvas p-8">
            {TONES.map((tone) => (
              <Toast
                key={tone}
                tone={tone}
                title={`${tone[0].toUpperCase()}${tone.slice(1)} toast`}
                onDismiss={() => {}}
                dismissLabel={`Dismiss the ${tone} toast`}
              >
                The same card in both themes.
              </Toast>
            ))}
            <Toast
              tone="critical"
              title="Save failed"
              actionLabel="Retry"
              onAction={() => {}}
              onDismiss={() => {}}
              dismissLabel="Dismiss the save failure"
            >
              With an action, so it never auto-dismisses.
            </Toast>
          </div>
        </div>
      ))}
    </div>
  ),
};

/* Flows wait on real timers with short durations, so a run takes seconds,
   not the 6 the default would. */
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/* Move focus to an element. A window that isn't focused — a background tab, some
   CI browsers — moves focus without firing focus events, which is what the
   toast listens to, so fire the one the browser skipped. */
const focusOn = (el: HTMLElement) => {
  el.focus();
  if (!document.hasFocus()) fireEvent.focusIn(el);
};

/** A toast that unmounts when it dismisses — as a caller's state would make it. */
function Dismissing({ onDismiss, ...props }: React.ComponentProps<typeof Toast>) {
  const [shown, setShown] = React.useState(true);
  return shown ? (
    <Toast
      {...props}
      onDismiss={() => {
        setShown(false);
        onDismiss?.();
      }}
    />
  ) : (
    <p className="text-label-sm-medium text-text-secondary">Dismissed</p>
  );
}

/** **Flow:** with a `duration`, the toast dismisses itself once it runs out. */
export const AutoDismissesAfterItsDuration: Story = {
  parameters: { controls: { disable: true } },
  args: { onDismiss: fn() },
  render: (args) => (
    <Dismissing tone="success" title="Draft saved" duration={1000} onDismiss={args.onDismiss}>
      Nothing to do.
    </Dismissing>
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Draft saved')).toBeVisible();
    await expect(args.onDismiss).not.toHaveBeenCalled();
    await waitFor(() => expect(args.onDismiss).toHaveBeenCalledTimes(1), { timeout: 2000 });
    await expect(canvas.queryByText('Draft saved')).not.toBeInTheDocument();
  },
};

/**
 * **Flow:** WCAG 2.2.1 — the timer holds while the pointer is over the toast
 * and while focus is inside it, and resumes when either leaves. The dismiss
 * control is reachable by keyboard and closes it on the spot.
 */
export const PausesOnHoverAndFocus: Story = {
  parameters: { controls: { disable: true } },
  args: { onDismiss: fn(), onPauseChange: fn() },
  render: (args) => (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Dismissing
        data-testid="hovered"
        tone="success"
        title="Deliverable submitted"
        duration={1500}
        onDismiss={args.onDismiss}
        onPauseChange={args.onPauseChange}
      >
        Hover holds this one.
      </Dismissing>
      <Dismissing
        tone="info"
        title="Sync finished"
        duration={1500}
        dismissLabel="Dismiss the sync message"
        onDismiss={args.onDismiss}
      >
        Focus holds this one.
      </Dismissing>
    </div>
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    /* Hold both at once, before either 1.5s timer can run out: focus on the
       second toast's dismiss control, the pointer over the first. */
    const dismissSync = canvas.getByRole('button', { name: 'Dismiss the sync message' });
    focusOn(dismissSync);
    await userEvent.hover(canvas.getByTestId('hovered'));
    await waitFor(() => expect(args.onPauseChange).toHaveBeenLastCalledWith(true));
    /* Well past their 1.5s, both are still there. */
    await sleep(2000);
    await expect(args.onDismiss).not.toHaveBeenCalled();
    await expect(canvas.getByText('Deliverable submitted')).toBeVisible();
    await expect(canvas.getByText('Sync finished')).toBeVisible();

    /* The dismiss control works from the keyboard. */
    await userEvent.keyboard('{Enter}');
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
    await expect(canvas.queryByText('Sync finished')).not.toBeInTheDocument();

    /* Leave the first: it resumes and runs out. */
    await userEvent.unhover(canvas.getByTestId('hovered'));
    await waitFor(() => expect(args.onPauseChange).toHaveBeenLastCalledWith(false));
    await waitFor(() => expect(args.onDismiss).toHaveBeenCalledTimes(2), { timeout: 3000 });
  },
};

/**
 * **Flow:** a toast with an action does not dismiss itself on a short or default
 * `duration` — the user is never made to race a timer to reach a control. (Only
 * `MIN_ACTION_TOAST_DURATION` or more starts a countdown: see `UndoSnackbar`.)
 */
export const ActionNeverAutoDismisses: Story = {
  parameters: { controls: { disable: true } },
  args: { onDismiss: fn(), onAction: fn() },
  render: (args) => (
    <Dismissing
      tone="critical"
      title="Save failed"
      duration={300}
      actionLabel="Retry"
      onAction={args.onAction}
      onDismiss={args.onDismiss}
    >
      We could not reach the server.
    </Dismissing>
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await sleep(1000);
    await expect(args.onDismiss).not.toHaveBeenCalled();
    await expect(canvas.getByText('Save failed')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));
    await expect(args.onAction).toHaveBeenCalledTimes(1);
  },
};

/**
 * **Flow:** the "Undo" snackbar. A toast with an action stays until dismissed, unless it is given a `duration` of at
 * least `MIN_ACTION_TOAST_DURATION` (15 seconds): then it counts down like any other, with the timer bar, and still
 * pauses on hover and focus and can be dismissed at once. (The 15 seconds are not waited out here; the story checks
 * that the countdown is running, and that holding the pointer over it holds the timer.)
 */
export const UndoSnackbar: Story = {
  parameters: { controls: { disable: true } },
  args: { onDismiss: fn(), onAction: fn() },
  render: (args) => (
    <Dismissing
      tone="info"
      title="Problem card deleted"
      duration={MIN_ACTION_TOAST_DURATION}
      actionLabel="Undo"
      onAction={args.onAction}
      onDismiss={args.onDismiss}
    />
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const toast = canvas.getByText('Problem card deleted').closest('[data-tone]') as HTMLElement;
    /* Timed, though it carries an action: the countdown is on. */
    await expect(toast).toHaveAttribute('data-duration', String(MIN_ACTION_TOAST_DURATION));
    await expect(toast).toHaveAttribute('data-paused', 'false');
    /* Not gone early. */
    await sleep(500);
    await expect(args.onDismiss).not.toHaveBeenCalled();
    /* Held while the pointer is over it, so there is time to reach Undo. */
    await userEvent.hover(canvas.getByRole('button', { name: 'Undo' }));
    await expect(toast).toHaveAttribute('data-paused', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Undo' }));
    await expect(args.onAction).toHaveBeenCalledTimes(1);
    /* The X is there too (its close is covered by `Dismissible`); the story ends with the toast on screen. */
    await expect(canvas.getByRole('button', { name: 'Dismiss: Problem card deleted' })).toBeVisible();
  },
};

/**
 * **Flow:** a `duration` shorter than the floor beside an action is ignored: no countdown starts, and the toast stays.
 */
export const ShortDurationWithActionIsIgnored: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { controls: { disable: true }, chromatic: { disableSnapshot: true } },
  args: { onDismiss: fn() },
  render: (args) => (
    <Dismissing tone="info" title="Problem card deleted" duration={MIN_ACTION_TOAST_DURATION - 1} actionLabel="Undo" onDismiss={args.onDismiss} />
  ),
  play: async ({ canvasElement }) => {
    const toast = within(canvasElement).getByText('Problem card deleted').closest('[data-tone]') as HTMLElement;
    await expect(toast).not.toHaveAttribute('data-duration');
  },
};

/**
 * **Flow:** through `useToast()`, the live regions are in the page before any
 * toast arrives — that is what gets them announced. Errors land in the
 * assertive `role="alert"` region, everything else in the polite
 * `role="status"` one, and focus never leaves the button the user pressed.
 */
export const ProviderRoutesToLiveRegions: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <ToastProvider>
      <div className="flex min-h-96 flex-col gap-4 bg-surface-canvas p-8">
        <ToastTriggers />
      </div>
    </ToastProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const polite = screen.getByRole('status');
    const assertive = screen.getByRole('alert');
    /* Already there, already empty. */
    await expect(polite).toBeEmptyDOMElement();
    await expect(assertive).toBeEmptyDOMElement();

    const raisePolite = canvas.getByRole('button', { name: 'Polite toast' });
    await userEvent.click(raisePolite);
    await waitFor(() => expect(within(polite).getByText('Draft saved')).toBeVisible());
    await expect(assertive).toBeEmptyDOMElement();
    await expect(raisePolite).toHaveFocus();

    const raiseError = canvas.getByRole('button', { name: 'Assertive toast, with an action' });
    await userEvent.click(raiseError);
    await waitFor(() => expect(within(assertive).getByText('Save failed')).toBeVisible());
    await expect(raiseError).toHaveFocus();

    await userEvent.click(canvas.getByRole('button', { name: 'Dismiss all' }));
    await waitFor(() => {
      expect(polite).toBeEmptyDOMElement();
      expect(assertive).toBeEmptyDOMElement();
    });
  },
};

const MISSING_TITLE = 'You need to fill in this field before submitting the Added Value';

function BlockedSubmitForm() {
  const { toast, dismissAll } = useToast();
  const [title, setTitle] = React.useState('');
  const [error, setError] = React.useState<string | undefined>();
  return (
    <form
      className="flex max-w-md flex-col gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) {
          setError(undefined);
          dismissAll();
          return;
        }
        setError(MISSING_TITLE);
        toast(missingInput('Title'));
      }}
    >
      <Field label="Title" required error={error}>
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Type in the title"
        />
      </Field>
      <div>
        <Button type="submit">Submit</Button>
      </div>
    </form>
  );
}

/**
 * **Flow:** a blocked Submit on an Added Value, the one place a toast repeats an
 * error the user must fix (see the doc). The field's error is the message, and
 * `Field` announces it with `role="alert"`. The "Missing input" toast shows the
 * same problem on screen, so it is raised with `announce: false`: it lands
 * outside both live regions, and the problem is said once.
 */
export const BlockedSubmitIsSaidOnce: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <ToastProvider>
      <div className="min-h-96 bg-surface-canvas p-8">
        <BlockedSubmitForm />
      </div>
    </ToastProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const polite = screen.getByRole('status');
    const assertive = screen.getByRole('alert');

    await userEvent.click(canvas.getByRole('button', { name: 'Submit' }));

    /* The one announcement: the field's own error. */
    const fieldError = await canvas.findByText(MISSING_TITLE);
    await expect(fieldError.closest('[role="alert"]')).not.toBeNull();

    /* The toast is on screen, but in neither live region. */
    const toastTitle = await screen.findByText('Missing input');
    /* It fades in, so it is visible once that is done. */
    await waitFor(() => expect(toastTitle).toBeVisible());
    await expect(toastTitle.closest('[aria-live]')).toBeNull();
    await expect(polite).toBeEmptyDOMElement();
    await expect(assertive).toBeEmptyDOMElement();

    /* It still closes like any toast. */
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss: Missing input' }));
    await waitFor(() => expect(screen.queryByText('Missing input')).toBeNull());
    await expect(fieldError).toBeVisible();
  },
};

/** The recipes: each message the product raises more than once, written once. `toast(changesSaved())`. */
function RecipeButtons() {
  const { toast } = useToast();
  return (
    <div className="flex max-w-md flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={() => toast(missingInput('Initiator', 'select-any'))}>
        Missing input
      </Button>
      <Button variant="secondary" size="sm" onClick={() => toast(unavailableAssignee())}>
        Assignee unavailable
      </Button>
      <Button variant="secondary" size="sm" onClick={() => toast(changesSaved())}>
        Changes saved
      </Button>
      <Button variant="secondary" size="sm" onClick={() => toast(changesNotSaved())}>
        Changes not saved
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => toast(bulkUpdated({ property: 'Status', value: 'Backlog', count: 2 }))}
      >
        Bulk update
      </Button>
      <Button variant="secondary" size="sm" onClick={() => toast(discarded('VCP-1234'))}>
        Discarded
      </Button>
      <Button variant="secondary" size="sm" onClick={() => toast(undoDeletion('Problem set', () => {}))}>
        Undo deletion
      </Button>
    </div>
  );
}

export const Recipes: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <ToastProvider>
      <div className="min-h-96 bg-surface-canvas p-8">
        <RecipeButtons />
      </div>
    </ToastProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Changes saved' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Bulk update' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Undo deletion' }));
    const saved = await screen.findByText('Changes saved', { selector: 'p' });
    const bulk = await screen.findByText('Status changed to Backlog for 2 Added Values.');
    await expect(saved.closest('[data-tone]')).toHaveAttribute('data-tone', 'success');
    await expect(bulk).toBeInTheDocument();
    const undo = await screen.findByText('Problem set deleted');
    await expect(undo.closest('[data-tone]')).toHaveAttribute('data-tone', 'info');
    await expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();

    /* A critical toast stays until it is dismissed: no timer. A blocked Submit is the one
       critical toast that times out, because the error under the field stays. */
    await userEvent.click(canvas.getByRole('button', { name: 'Changes not saved' }));
    const failed = (await screen.findByText('Changes not saved', { selector: 'p' })).closest('[data-tone]');
    await expect(failed).toHaveAttribute('data-tone', 'critical');
    await expect(failed).not.toHaveAttribute('data-duration');
    await userEvent.click(canvas.getByRole('button', { name: 'Missing input' }));
    const missing = (await screen.findByText('Missing input', { selector: 'p' })).closest('[data-tone]');
    await expect(missing).toHaveAttribute('data-tone', 'critical');
    await expect(missing).toHaveAttribute('data-duration', '6000');
  },
};

function StackButtons() {
  const { toast, dismissAll } = useToast();
  const n = React.useRef(0);
  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        onClick={() => {
          n.current += 1;
          toast({ tone: 'info', title: `Message ${n.current}`, description: 'Something happened, and this says what.', duration: null });
        }}
      >
        Add a toast
      </Button>
      <Button size="sm" variant="tertiary" onClick={dismissAll}>
        Clear
      </Button>
    </div>
  );
}

/**
 * **Flow:** the stack. Toasts sit top right, 24 from the top and the right, oldest at the top and each new one
 * beneath. Past what the page has room for, the newest wait, and show when a toast is dismissed; the rest
 * move up smoothly as it goes.
 */
export const StackBehaviour: Story = {
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => (
    <ToastProvider>
      <div className="min-h-96 bg-surface-canvas p-8">
        <StackButtons />
      </div>
    </ToastProvider>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const add = canvas.getByRole('button', { name: 'Add a toast' });

    await userEvent.click(add);
    const first = await screen.findByText('Message 1');
    const card = () => screen.getByText('Message 1').closest('[data-tone]') as HTMLElement;
    await waitFor(() => expect(card().getBoundingClientRect().top).toBeCloseTo(24, 0));
    await expect(window.innerWidth - card().getBoundingClientRect().right).toBeCloseTo(24, 0);

    /* The oldest is at the top; the newest is beneath. */
    await userEvent.click(add);
    await userEvent.click(add);
    await screen.findByText('Message 3');
    const tops = ['Message 1', 'Message 2', 'Message 3'].map(
      (t) => (screen.getByText(t).closest('[data-tone]') as HTMLElement).getBoundingClientRect().top,
    );
    await expect(tops[0] < tops[1] && tops[1] < tops[2]).toBe(true);

    /* More than the page has room for: the stack never runs off the bottom, and the rest wait. */
    for (let i = 0; i < 20; i += 1) await userEvent.click(add);
    await waitFor(async () => {
      const cards = Array.from(document.querySelectorAll<HTMLElement>('[role="status"] [data-tone]'));
      await expect(cards.length).toBeLessThan(23);
      await expect(cards.length).toBeGreaterThan(3);
      const bottom = Math.max(...cards.map((c) => c.getBoundingClientRect().bottom));
      await expect(bottom).toBeLessThanOrEqual(window.innerHeight - 24 + 1);
    });
    const before = document.querySelectorAll('[role="status"] [data-tone]').length;
    await expect(screen.queryByText('Message 23', { selector: '[role="status"] p' })).toBeNull();

    /* Dismiss the oldest: the first waiting toast takes its room. */
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss: Message 1' }));
    await waitFor(() => expect(first).not.toBeVisible());
    await waitFor(() => expect(document.querySelectorAll('[role="status"] [data-tone]').length).toBeGreaterThanOrEqual(before));
    await userEvent.click(canvas.getByRole('button', { name: 'Clear' }));
  },
};

const onUndoPressed = fn();

function UndoTrigger() {
  const { toast } = useToast();
  return (
    <Button variant="secondary" size="sm" onClick={() => toast(undoDeletion('Problem set', onUndoPressed))}>
      Delete the set
    </Button>
  );
}

/** Pressing the action runs it and closes the toast: Figma's undo flow ends with "the snackbar disappears". */
export const ActionClosesToast: Story = {
  tags: ['!dev', '!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true }, chromatic: { disableSnapshot: true } },
  render: () => (
    <ToastProvider>
      <div className="min-h-96 bg-surface-canvas p-8">
        <UndoTrigger />
      </div>
    </ToastProvider>
  ),
  play: async ({ canvasElement }) => {
    onUndoPressed.mockClear();
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Delete the set' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await expect(onUndoPressed).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull());
    await waitFor(() => expect(screen.queryByText('Problem set deleted')).toBeNull());
  },
};
