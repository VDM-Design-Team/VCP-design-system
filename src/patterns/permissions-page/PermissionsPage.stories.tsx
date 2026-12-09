import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { PermissionsPage, type PermissionsPageProps } from './PermissionsPage';
import { PROJECT_MANAGER_DEFAULT_RIGHTS, type ProjectManagerRights } from '../../lib/project-manager-rights';
import { ToastProvider, ToastViewport, changesNotSaved, changesSaved, useToast } from '../../components/toast';
import { ConfirmModal, confirmations } from '../../components/confirm-modal';
import { AppShell } from '../../templates/app-shell';
import { Sidebar } from '../sidebar';
import { TopBar } from '../top-bar';

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
const MOVE_STAGES = 'Move stages without being assigned, or skip one Project Manager';

const meta = {
  title: 'Patterns/PermissionsPage',
  component: PermissionsPage,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The Super Admin’s Permissions page: what a Project Manager can do on the AVs of the projects they manage, one list for all of them, under ' +
          'one save bar. Nothing changes until Save Changes; Cancel puts the switches back; leaving with changes asks the leave question. The data, ' +
          'the save and the toasts are the app’s. Built to Figma’s Project Manager section (05, 06). It goes in `AppShell`’s `page` slot.',
      },
    },
  },
  args: {
    rights: PROJECT_MANAGER_DEFAULT_RIGHTS,
    onSave: fn(),
    onDirtyChange: fn(),
  },
  decorators: [
    (Story, { parameters }) =>
      parameters.inShell ? (
        <Story />
      ) : (
        <div className="min-h-screen bg-surface-canvas">
          <Story />
        </div>
      ),
  ],
} satisfies Meta<typeof PermissionsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/* The app around the page, as it would be written: it owns the saved rights, the save and the toasts. */
function App({ failSave, ...args }: PermissionsPageProps & { failSave?: boolean }) {
  const { toast } = useToast();
  const [saved, setSaved] = React.useState(args.rights);
  return (
    <PermissionsPage
      {...args}
      rights={saved}
      onSave={async (next) => {
        args.onSave(next);
        await wait(200);
        if (failSave) {
          /* The edits stay (the saved rights do not change), and the toast says so. */
          toast(changesNotSaved());
          throw new Error('Not saved');
        }
        setSaved(next);
        toast(changesSaved());
      }}
    />
  );
}

const app = (extra: { failSave?: boolean } = {}): Story['render'] =>
  function Render(args) {
    return (
      <ToastProvider position="top-right">
        <App {...args} {...extra} />
        <ToastViewport />
      </ToastProvider>
    );
  };

const body = () => within(document.body);

/** Would the browser ask before leaving? It does when the page has called `preventDefault` on `beforeunload`. */
const asksBeforeLeaving = () => {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
};

/** Figma 05: the ten rights as saved, every one on but Delete AVs, and nothing to save. */
export const Default: Story = {
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { level: 1, name: 'Permissions' })).toBeVisible();
    await expect(c.getByRole('region', { name: 'Project Manager' })).toBeVisible();
    await expect(
      c.getByText(
        'What a Project Manager can do on the Added Values of the projects they manage, in the domains they can open. On every other AV they are a User. Admins can always do all of it.',
      ),
    ).toBeVisible();
    await expect(c.getByRole('table', { name: 'What a Project Manager can do' })).toBeVisible();
    await expect(c.getAllByRole('switch')).toHaveLength(10);
    await expect(c.getByRole('switch', { name: 'Delete AVs Project Manager' })).not.toBeChecked();
    await expect(
      c.getByText(
        'Saved changes apply to every Project Manager at once. Who is a Project Manager, and for which projects, is set in Accounts.',
      ),
    ).toBeVisible();
    await expect(c.getByText('No unsaved changes')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Save Changes' })).toHaveAttribute('aria-disabled', 'true');
    await expect(asksBeforeLeaving()).toBe(false);
  },
};

/** Figma 06: one switch off. Nothing is saved yet; the bar counts the change, and leaving now would ask. */
export const OneUnsavedChange: Story = {
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: MOVE_STAGES }));
    await expect(c.getByRole('switch', { name: MOVE_STAGES })).not.toBeChecked();
    await expect(c.getByText('1 unsaved change')).toBeVisible();
    await expect(c.getByRole('button', { name: 'Save Changes' })).not.toHaveAttribute('aria-disabled', 'true');
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(true, 1);
    await expect(args.onSave).not.toHaveBeenCalled();
    await expect(asksBeforeLeaving()).toBe(true);
  },
};

/** The bar counts each switch that differs from what is saved: flipping one back takes it off the count. */
export const CountsWhatDiffers: Story = {
  render: app(),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: MOVE_STAGES }));
    await userEvent.click(c.getByRole('switch', { name: 'Delete AVs Project Manager' }));
    await expect(c.getByText('2 unsaved changes')).toBeVisible();
    await userEvent.click(c.getByRole('switch', { name: MOVE_STAGES }));
    await expect(c.getByText('1 unsaved change')).toBeVisible();
  },
};

/** Cancel puts every switch back to what is saved, and the page stays. */
export const Cancel: Story = {
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: MOVE_STAGES }));
    await userEvent.click(c.getByRole('switch', { name: 'Delete AVs Project Manager' }));
    const cancel = c.getByRole('button', { name: 'Cancel' });
    await userEvent.click(cancel);
    await expect(c.getByRole('switch', { name: MOVE_STAGES })).toBeChecked();
    await expect(c.getByRole('switch', { name: 'Delete AVs Project Manager' })).not.toBeChecked();
    await expect(c.getByText('No unsaved changes')).toBeVisible();
    await expect(cancel).toHaveFocus();
    await expect(args.onDirtyChange).toHaveBeenLastCalledWith(false, 0);
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

/** Save Changes: the switches lock while it is in flight, then the app's toast, and nothing left to save. */
export const Save: Story = {
  render: app(),
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: MOVE_STAGES }));
    const save = c.getByRole('button', { name: 'Save Changes' });
    await userEvent.click(save);
    await expect(c.getByRole('switch', { name: MOVE_STAGES })).toBeDisabled();
    await expect(args.onSave).toHaveBeenCalledWith({
      ...PROJECT_MANAGER_DEFAULT_RIGHTS,
      'move-stages': false,
    });
    await waitFor(() => expect(body().getByText('Changes saved')).toBeVisible(), { timeout: 3000 });
    await expect(c.getByText('No unsaved changes')).toBeVisible();
    await expect(c.getByRole('switch', { name: MOVE_STAGES })).not.toBeChecked();
    await expect(c.getByRole('switch', { name: MOVE_STAGES })).toBeEnabled();
    /* Save Changes keeps focus: it stays focusable with nothing left to save. */
    await expect(save).toHaveFocus();
  },
};

/** The save fails: the app's toast says so, and the edits stay to be tried again. */
export const SaveFails: Story = {
  render: app({ failSave: true }),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: MOVE_STAGES }));
    await userEvent.click(c.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(body().getByText('Changes not saved')).toBeVisible(), { timeout: 3000 });
    await waitFor(() => expect(c.getByRole('switch', { name: MOVE_STAGES })).toBeEnabled());
    await expect(c.getByRole('switch', { name: MOVE_STAGES })).not.toBeChecked();
    await expect(c.getByText('1 unsaved change')).toBeVisible();
  },
};

/** Rights saved by someone else (or loaded late) come in: a page with no edits follows them. */
export const RightsChangeUnderneath: Story = {
  render: function Render(args) {
    const [rights, setRights] = React.useState<ProjectManagerRights>(args.rights);
    return (
      <>
        <button type="button" className="sr-only" onClick={() => setRights({ ...rights, delete: true })}>
          Load saved rights
        </button>
        <PermissionsPage {...args} rights={rights} />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'Load saved rights' }));
    await expect(c.getByRole('switch', { name: 'Delete AVs Project Manager' })).toBeChecked();
    await expect(c.getByText('No unsaved changes')).toBeVisible();
  },
};

/* The page in the app, as Figma 05 draws it: the Super Admin's rail with Permissions under Accounts. The app asks the leave question when
   the rail is used with unsaved changes, from the page's `onDirtyChange`. */
function InApp(args: PermissionsPageProps) {
  const [active, setActive] = React.useState('permissions');
  const [dirty, setDirty] = React.useState(false);
  const [going, setGoing] = React.useState<string | null>(null);
  return (
    <>
      <AppShell
        sidebar={<Sidebar userType="super-admin" active={active} onNavigate={(key) => (dirty ? setGoing(key) : setActive(key))} />}
        /* Figma 05's bar has no action, and the logo is the rail's. */
        topBar={<TopBar showLeftSide={false} notifications={1} user={{ name: 'Francis M.' }} />}
        page={
          active === 'permissions' ? (
            <PermissionsPage
              {...args}
              onDirtyChange={(d, n) => {
                args.onDirtyChange?.(d, n);
                setDirty(d);
              }}
            />
          ) : (
            <h1 className="px-8 pt-8 text-body-lg-semibold text-text-secondary">Domains</h1>
          )
        }
      />
      <ConfirmModal
        open={going !== null}
        onClose={() => setGoing(null)}
        onConfirm={() => {
          setDirty(false);
          setActive(going!);
          setGoing(null);
        }}
        {...confirmations.leavePage()}
      />
    </>
  );
}

/** In the app (Figma 05): Permissions selected in the Super Admin's rail, under Accounts. */
export const InTheApp: Story = {
  parameters: { inShell: true },
  render: (args) => <InApp {...args} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const rows = c.getAllByRole('button').map((b) => b.textContent?.trim());
    await expect(rows.indexOf('Permissions')).toBe(rows.indexOf('Accounts') + 1);
    await expect(c.getByRole('button', { name: 'Permissions' })).toHaveAttribute('aria-current', 'page');
    await expect(c.getByRole('heading', { level: 1, name: 'Permissions' })).toBeVisible();
  },
};

/** With a change unsaved, the rail asks the leave question before it goes (Figma 06's note): Cancel stays, Confirm leaves. */
export const LeaveQuestion: Story = {
  parameters: { inShell: true },
  render: (args) => <InApp {...args} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('switch', { name: MOVE_STAGES }));
    const domains = c.getByRole('button', { name: 'Domains' });
    await userEvent.click(domains);
    const ask = await body().findByRole('alertdialog', { name: 'Are you sure you want to leave?' });
    await userEvent.click(within(ask).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(domains).toHaveFocus());
    await expect(c.getByText('1 unsaved change')).toBeVisible();
    await userEvent.click(domains);
    await userEvent.click(within(await body().findByRole('alertdialog')).getByRole('button', { name: 'Confirm' }));
    await expect(await c.findByRole('heading', { level: 1, name: 'Domains' })).toBeVisible();
  },
};

/** Tokens only, so dark comes for free (Figma 06's state). */
export const DarkTheme: Story = {
  globals: { theme: 'dark' },
  render: app(),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('switch', { name: MOVE_STAGES }));
  },
};
