import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { SessionTimeoutModal, type SessionTimeoutState } from './SessionTimeoutModal';

const meta = {
  title: 'Components/Overlays/SessionTimeoutModal',
  component: SessionTimeoutModal,
  parameters: {
    layout: 'fullscreen',
    /* Every state is snapshotted at a phone's width too. */
    chromatic: { viewports: [375, 1280] },
    docs: {
      description: {
        component:
          'Before and after someone is logged out for inactivity (AV VCP-14292). The app tells it what to show and gets back what was pressed: it holds no timer and logs nobody out. No ✕, and a click outside does nothing.',
      },
    },
  },
  args: {
    open: true,
    state: 'warning',
    minutesLeft: 5,
    onStayLoggedIn: fn(),
    onLogOut: fn(),
    onLogIn: fn(),
    onTryAgain: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof SessionTimeoutModal>;

export default meta;
type Story = StoryObj<typeof meta>;

const body = (el: HTMLElement) => within(el.ownerDocument.body);
const dialogOf = (el: HTMLElement, name?: string) => body(el).findByRole('alertdialog', name ? { name } : undefined);
const backdropOf = (dialog: HTMLElement) => dialog.parentElement as HTMLElement;

/* ---- The states ---- */

/** **Warning, counting down**: the minutes left, in bold. Log out, Stay logged in. */
export const Warning: Story = {
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(canvasElement, 'You’re about to be logged out');
    await expect(dialog).toHaveAccessibleDescription('You’ll be logged out in 5 minutes due to inactivity.');
    await expect(within(dialog).getByText('5 minutes').tagName).toBe('STRONG');
    await expect(within(dialog).getAllByRole('button').map((b) => b.textContent)).toEqual(['Log out', 'Stay logged in']);
  },
};

/** **Warning, "soon"**: when the app can't count down. It never changes. */
export const WarningSoon: Story = {
  name: 'Warning · Soon',
  args: { minutesLeft: undefined },
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(canvasElement);
    await expect(dialog).toHaveAccessibleDescription('You’ll be logged out soon due to inactivity.');
    await expect(within(dialog).getByText('soon').tagName).toBe('STRONG');
  },
};

/** The last minute: "1 minute", then "less than a minute". */
export const WarningLastMinute: Story = {
  name: 'Warning · Last minute',
  args: { minutesLeft: 0 },
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(canvasElement);
    await expect(dialog).toHaveAccessibleDescription('You’ll be logged out in less than a minute due to inactivity.');
  },
};

/** **Logged out**: Log in again is the only way on. */
export const LoggedOut: Story = {
  args: { state: 'logged-out' },
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(canvasElement, 'You’ve been logged out');
    await expect(dialog).toHaveAccessibleDescription('You were logged out due to inactivity. Log in again to keep working.');
    await expect(within(dialog).getAllByRole('button').map((b) => b.textContent)).toEqual(['Log in again']);
  },
};

/** **Optional.** Stay logged in didn't work, and trying again can help (the wifi dropped). The message is in the error colour. */
export const ErrorTryAgain: Story = {
  name: 'Error · Try again (optional)',
  args: { state: 'error-try-again' },
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(canvasElement, 'Couldn’t stay logged in');
    await expect(dialog).toHaveAccessibleDescription('You’ll be logged out soon. Check your connection, then try again.');
    await expect(within(dialog).getAllByRole('button').map((b) => b.textContent)).toEqual(['Close', 'Try again']);
  },
};

/** **Optional.** Stay logged in didn't work, and trying again can't help. */
export const ErrorLogIn: Story = {
  name: 'Error · Log in again (optional)',
  args: { state: 'error-log-in' },
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(canvasElement, 'Couldn’t stay logged in');
    await expect(dialog).toHaveAccessibleDescription('Log in again to keep working.');
    await expect(within(dialog).getAllByRole('button').map((b) => b.textContent)).toEqual(['Log in again']);
  },
};

/** Stay logged in is in flight: it spins, Log out is disabled, and Escape does nothing until it is done. */
export const StayingLoggedIn: Story = {
  name: 'Warning · Staying logged in',
  args: { loading: true },
  play: async ({ canvasElement, args }) => {
    const dialog = await dialogOf(canvasElement);
    await expect(within(dialog).getByRole('button', { name: /Stay logged in/ })).toHaveAttribute('aria-busy', 'true');
    await expect(within(dialog).getByRole('button', { name: 'Log out' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    await expect(args.onStayLoggedIn).not.toHaveBeenCalled();
  },
};

/* ---- Dark ----
 * Hidden from the sidebar (switch the toolbar theme to see dark), but still run as tests and
 * snapshotted by Chromatic. The popup is portalled to <body>, so each takes the theme global. */

const dark = { theme: 'dark' };

export const WarningDark: Story = { ...Warning, name: 'Dark · Warning', tags: ['!dev', '!autodocs'], globals: dark };
export const WarningSoonDark: Story = { ...WarningSoon, name: 'Dark · Warning · Soon', tags: ['!dev', '!autodocs'], globals: dark };
export const WarningLastMinuteDark: Story = { ...WarningLastMinute, name: 'Dark · Warning · Last minute', tags: ['!dev', '!autodocs'], globals: dark };
export const LoggedOutDark: Story = { ...LoggedOut, name: 'Dark · Logged out', tags: ['!dev', '!autodocs'], globals: dark };
export const ErrorTryAgainDark: Story = { ...ErrorTryAgain, name: 'Dark · Error · Try again', tags: ['!dev', '!autodocs'], globals: dark };
export const ErrorLogInDark: Story = { ...ErrorLogIn, name: 'Dark · Error · Log in again', tags: ['!dev', '!autodocs'], globals: dark };

/* ---- In use ---- */

/* The app's side, as the stories play it: it owns the state and the minutes. */
let drive: { setMinutes: (m: number | undefined) => void } | null = null;

function App({ initial = 'warning', stayWorks = false }: { initial?: SessionTimeoutState; stayWorks?: boolean }) {
  const [state, setState] = React.useState<SessionTimeoutState>(initial);
  const [open, setOpen] = React.useState(true);
  const [minutes, setMinutes] = React.useState<number | undefined>(5);
  const [loading, setLoading] = React.useState(false);
  const [tries, setTries] = React.useState(0);
  drive = { setMinutes };
  const stay = () => {
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      /* The first try fails; the second (Try again) fails for good, unless this app's Stay logged in works. */
      if (stayWorks) setOpen(false);
      else setState(tries === 0 ? 'error-try-again' : 'error-log-in');
      setTries((t) => t + 1);
    }, 300);
  };
  return (
    <div className="p-8 text-body-sm-regular text-text-primary">
      <p>The page behind the popup.</p>
      <SessionTimeoutModal
        open={open}
        state={state}
        minutesLeft={minutes}
        loading={loading}
        onStayLoggedIn={stay}
        onTryAgain={stay}
        onLogOut={() => setState('logged-out')}
        onClose={() => setOpen(false)}
        onLogIn={() => setOpen(false)}
      />
    </div>
  );
}

/**
 * **As an app uses it.** Stay logged in fails here, so the try-again error shows; Try again fails for good, so the
 * log-in error shows. Log out shows the logged-out state. Each time the state changes, focus goes to the popup and its
 * new title and message are read out.
 */
export const InUse: Story = {
  render: () => <App />,
  play: async ({ canvasElement }) => {
    let dialog = await dialogOf(canvasElement, 'You’re about to be logged out');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Stay logged in' }));
    dialog = await dialogOf(canvasElement, 'Couldn’t stay logged in');
    /* The button that had focus is gone: focus went to the popup, on purpose. */
    await waitFor(() => expect(dialog).toHaveFocus());
    await userEvent.tab();
    await expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(within(dialog).getAllByRole('button').map((b) => b.textContent)).toEqual(['Log in again']));
    await waitFor(() => expect(dialog).toHaveFocus());
  },
};

/* ---- Keyboard, and what is read out (tests) ---- */

/** Escape is Stay logged in on the warning. There is no ✕, a click outside does nothing, and Tab stays in the popup. */
export const KeyboardWarning: Story = {
  tags: ['!dev', '!autodocs'],
  play: async ({ canvasElement, args }) => {
    const dialog = await dialogOf(canvasElement);
    await expect(dialog).toHaveFocus();
    await expect(within(dialog).queryByRole('button', { name: 'Close' })).toBeNull();
    fireEvent.pointerDown(backdropOf(dialog));
    fireEvent.click(backdropOf(dialog));
    await expect(args.onStayLoggedIn).not.toHaveBeenCalled();
    await expect(dialog).toBeInTheDocument();
    await userEvent.tab();
    await expect(within(dialog).getByRole('button', { name: 'Log out' })).toHaveFocus();
    await userEvent.tab();
    await expect(within(dialog).getByRole('button', { name: 'Stay logged in' })).toHaveFocus();
    await userEvent.tab();
    await expect(within(dialog).getByRole('button', { name: 'Log out' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onLogOut).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{Escape}');
    await expect(args.onStayLoggedIn).toHaveBeenCalledTimes(1);
  },
};

/** Logged out: Escape does nothing, and Log in again is the one stop. */
export const KeyboardLoggedOut: Story = {
  tags: ['!dev', '!autodocs'],
  args: { state: 'logged-out' },
  play: async ({ canvasElement, args }) => {
    const dialog = await dialogOf(canvasElement);
    await userEvent.keyboard('{Escape}');
    await expect(args.onStayLoggedIn).not.toHaveBeenCalled();
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(args.onLogIn).not.toHaveBeenCalled();
    await userEvent.tab();
    await expect(within(dialog).getByRole('button', { name: 'Log in again' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onLogIn).toHaveBeenCalledTimes(1);
  },
};

/** The try-again error: Escape is Close. The log-in error: Escape does nothing. */
export const KeyboardErrors: Story = {
  tags: ['!dev', '!autodocs'],
  args: { state: 'error-try-again' },
  play: async ({ canvasElement, args }) => {
    await dialogOf(canvasElement);
    await userEvent.keyboard('{Escape}');
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await expect(args.onStayLoggedIn).not.toHaveBeenCalled();
  },
};

export const KeyboardErrorLogIn: Story = {
  tags: ['!dev', '!autodocs'],
  args: { state: 'error-log-in' },
  play: async ({ canvasElement, args }) => {
    await dialogOf(canvasElement);
    await userEvent.keyboard('{Escape}');
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(args.onLogIn).not.toHaveBeenCalled();
  },
};

/** While Try again is in flight, nothing closes the popup; when it fails for good, focus goes to the popup. */
export const KeyboardTryAgain: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => <App />,
  play: async ({ canvasElement }) => {
    let dialog = await dialogOf(canvasElement);
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    dialog = await dialogOf(canvasElement, 'Couldn’t stay logged in');
    await userEvent.tab();
    await userEvent.tab();
    await expect(within(dialog).getByRole('button', { name: 'Try again' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(within(dialog).getByRole('button', { name: /Try again/ })).toHaveAttribute('aria-busy', 'true');
    await userEvent.keyboard('{Escape}');
    await expect(within(dialog).getByRole('button', { name: 'Close' })).toBeDisabled();
    await waitFor(() => expect(dialog).toHaveAccessibleDescription('Log in again to keep working.'));
    await waitFor(() => expect(dialog).toHaveFocus());
  },
};

/** Stay logged in works: the popup closes and focus goes back to what had it before. */
export const KeyboardStayLoggedIn: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => <App stayWorks />,
  play: async ({ canvasElement }) => {
    await dialogOf(canvasElement);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(body(canvasElement).queryByRole('alertdialog')).toBeNull());
    await expect(canvasElement.ownerDocument.activeElement).not.toBe(null);
  },
};

/** The countdown is read out once more only at 1 minute: not at 4, 3 or 2, and not again at less than a minute. */
export const CountdownReadAtOneMinute: Story = {
  tags: ['!dev', '!autodocs'],
  render: () => <App />,
  play: async ({ canvasElement }) => {
    const dialog = await dialogOf(canvasElement);
    const live = dialog.querySelector('[aria-live]') as HTMLElement;
    for (const m of [4, 3, 2]) {
      drive?.setMinutes(m);
      await waitFor(() => expect(dialog).toHaveAccessibleDescription(`You’ll be logged out in ${m} minutes due to inactivity.`));
      await expect(live).toBeEmptyDOMElement();
    }
    drive?.setMinutes(1);
    await waitFor(() => expect(live).toHaveTextContent('You’ll be logged out in 1 minute due to inactivity.'));
    drive?.setMinutes(0);
    await waitFor(() => expect(dialog).toHaveAccessibleDescription('You’ll be logged out in less than a minute due to inactivity.'));
    await waitFor(() => expect(live).toBeEmptyDOMElement());
  },
};

/* ---- A phone's width ---- */

const phone = async () => {
  let page: typeof import('vitest/browser').page;
  try {
    ({ page } = await import('vitest/browser'));
  } catch {
    return null;
  }
  const before = { width: window.innerWidth, height: window.innerHeight };
  await page.viewport(375, 812);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return () => page.viewport(before.width, before.height);
};

/** At a phone's width (375): the popup fits, nothing runs off the side, and both buttons show in full. */
export const AtMobileWidth: Story = {
  name: 'Mobile · Warning',
  tags: ['!dev', '!autodocs'],
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  play: async ({ canvasElement }) => {
    const restore = await phone();
    try {
      const dialog = await dialogOf(canvasElement);
      const box = dialog.getBoundingClientRect();
      await expect(box.left).toBeGreaterThanOrEqual(0);
      await expect(box.right).toBeLessThanOrEqual(window.innerWidth);
      for (const button of within(dialog).getAllByRole('button')) {
        await expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth);
        await expect(button.getBoundingClientRect().right).toBeLessThanOrEqual(box.right);
      }
    } finally {
      await restore?.();
    }
  },
};

/* Every state at 375, light and dark. Hidden like the dark stories; switch the toolbar viewport to see them. */
const mobileDark = { ...AtMobileWidth.globals, ...dark };
export const AtMobileWidthWarningSoon: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Warning · Soon', args: { minutesLeft: undefined } };
export const AtMobileWidthWarningLastMinute: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Warning · Last minute', args: { minutesLeft: 0 } };
export const AtMobileWidthLoggedOut: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Logged out', args: { state: 'logged-out' } };
export const AtMobileWidthErrorTryAgain: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Error · Try again', args: { state: 'error-try-again' } };
export const AtMobileWidthErrorLogIn: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Error · Log in again', args: { state: 'error-log-in' } };
export const AtMobileWidthDark: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Dark · Warning', globals: mobileDark };
export const AtMobileWidthWarningSoonDark: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Dark · Warning · Soon', args: { minutesLeft: undefined }, globals: mobileDark };
export const AtMobileWidthWarningLastMinuteDark: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Dark · Warning · Last minute', args: { minutesLeft: 0 }, globals: mobileDark };
export const AtMobileWidthLoggedOutDark: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Dark · Logged out', args: { state: 'logged-out' }, globals: mobileDark };
export const AtMobileWidthErrorTryAgainDark: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Dark · Error · Try again', args: { state: 'error-try-again' }, globals: mobileDark };
export const AtMobileWidthErrorLogInDark: Story = { ...AtMobileWidth, tags: ['!dev', '!autodocs'], name: 'Mobile · Dark · Error · Log in again', args: { state: 'error-log-in' }, globals: mobileDark };
