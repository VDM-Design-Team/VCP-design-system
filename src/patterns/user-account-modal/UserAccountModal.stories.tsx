import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { UserAccountModal } from './UserAccountModal';
import type { DomainAccessRow } from '../../components/domain-access-table';
import { Button } from '../../atoms/button';

const DOMAINS: DomainAccessRow[] = [
  { id: 'product', domain: 'Product', access: false, admin: false },
  { id: 'content', domain: 'BESA Content', access: false, admin: false },
  { id: 'partner', domain: 'BESA Partner', access: false, admin: false },
  { id: 'test', domain: 'BESA Test', access: false, admin: false },
];

/* What Figma shows for John: access to Product only. */
const JOHN_DOMAINS = DOMAINS.map((d) => (d.id === 'product' ? { ...d, access: true } : d));

const meta = {
  title: 'Patterns/UserAccountModal',
  component: UserAccountModal,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Adds a user or edits one from the Accounts page: a photo with Upload, Status, Name, Email, Proficiency, ' +
          '(when editing) Capacity Points with its own Save, and the Domain Access & Admin Rights table. It keeps its own ' +
          'draft and hands the whole of it to `onSubmit`.',
      },
    },
  },
  args: {
    open: true,
    onClose: fn(),
    domains: DOMAINS,
    statusOptions: ['Approved', 'Pending', 'Inactive'],
    proficiencyOptions: ['Junior', 'Mid', 'Senior'],
    onSubmit: fn(),
    onSaveCapacity: fn(),
    onUploadAvatar: fn(),
  },
} satisfies Meta<typeof UserAccountModal>;

export default meta;
type Story = StoryObj<typeof meta>;

const body = () => within(document.body);
/* The dialog is found with `findByRole`, not `getByRole`: it mounts one effect after the first render. Under `act` (the Vitest run) that has
   happened before the play function starts; in a built Storybook (what Chromatic tests) it has not. */

/** Add New User: the title reads "User", everything starts empty, and there is no Capacity Points. */
export const AddNewUser: Story = {
  args: { mode: 'new' },
  play: async () => {
    const dialog = await body().findByRole('dialog', { name: 'User' });
    const d = within(dialog);
    await expect(d.getByRole('textbox', { name: 'Name' })).toHaveValue('');
    await expect(d.getByRole('textbox', { name: 'Email' })).toHaveValue('');
    await expect(d.getByRole('combobox', { name: 'Status' })).toHaveValue('');
    await expect(d.queryByText('Capacity Points')).toBeNull();
    await expect(d.getByRole('heading', { name: 'Domain Access & Admin Rights' })).toBeVisible();
    await expect(d.getAllByText('No Access')).toHaveLength(4);
    await expect(d.getByRole('button', { name: 'Submit' })).toBeVisible();
  },
};

/** Edit User: the title is the user's name, the fields are filled, and Capacity Points saves on its own. */
export const EditUser: Story = {
  args: {
    mode: 'edit',
    domains: JOHN_DOMAINS,
    initial: { name: 'John', email: 'john@vdm.technology', status: 'Approved', proficiency: 'Junior', capacityPoints: 10 },
  },
  play: async ({ args }) => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    await expect(d.getByRole('textbox', { name: 'Name' })).toHaveValue('John');
    await expect(d.getByRole('textbox', { name: 'Email' })).toHaveValue('john@vdm.technology');
    await expect(d.getByRole('combobox', { name: 'Status' })).toHaveValue('Approved');
    await expect(d.getByRole('combobox', { name: 'Proficiency' })).toHaveValue('Junior');
    await expect(d.getByText('User')).toBeVisible();
    /* The form reads evenly: the selects' values are the same regular weight as the inputs'. */
    const weight = (el: HTMLElement) => getComputedStyle(el).fontWeight;
    await expect(weight(d.getByRole('combobox', { name: 'Status' }))).toBe(weight(d.getByRole('textbox', { name: 'Name' })));

    /* Capacity Points saves on its own: Save hands over the points, and Submit has not been pressed. */
    await userEvent.click(d.getByRole('button', { name: 'Increase Capacity Points' }));
    await userEvent.click(d.getByRole('button', { name: 'Save' }));
    await expect(args.onSaveCapacity).toHaveBeenCalledWith(11);
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

/** Submit with Name and Email wrong: it says what, under the field, moves focus to the first, and does not go through. */
export const Validation: Story = {
  args: { mode: 'new' },
  play: async ({ args }) => {
    const d = within(await body().findByRole('dialog', { name: 'User' }));
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));
    await expect(d.getByText('Enter a name.')).toBeVisible();
    await expect(d.getByText('Enter an email address.')).toBeVisible();
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(d.getByRole('textbox', { name: 'Name' })).toHaveFocus();

    /* Fixing a field clears what was said about it. */
    await userEvent.type(d.getByRole('textbox', { name: 'Name' }), 'Ada');
    await expect(d.queryByText('Enter a name.')).toBeNull();

    await userEvent.type(d.getByRole('textbox', { name: 'Email' }), 'ada@');
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));
    await expect(d.getByText(/Enter a valid email address/)).toBeVisible();
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

/** Valid, it hands the whole draft over: the fields, trimmed, and every domain's access (making someone an admin gives them Access too). */
export const Submits: Story = {
  args: { mode: 'new' },
  play: async ({ args }) => {
    const d = within(await body().findByRole('dialog', { name: 'User' }));
    await userEvent.type(d.getByRole('textbox', { name: 'Name' }), '  Ada Lovelace ');
    await userEvent.type(d.getByRole('textbox', { name: 'Email' }), 'ada@vdm.technology');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Status' }), 'Pending');
    await userEvent.selectOptions(d.getByRole('combobox', { name: 'Proficiency' }), 'Senior');
    await userEvent.click(d.getByRole('checkbox', { name: 'Product access' }));
    await userEvent.click(d.getByRole('checkbox', { name: 'BESA Test admin' }));
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));

    await expect(args.onSubmit).toHaveBeenCalledTimes(1);
    const draft = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0][0];
    await expect(draft).toMatchObject({ name: 'Ada Lovelace', email: 'ada@vdm.technology', status: 'Pending', proficiency: 'Senior' });
    await expect(draft.access.find((r: DomainAccessRow) => r.id === 'product')).toMatchObject({ access: true, admin: false });
    await expect(draft.access.find((r: DomainAccessRow) => r.id === 'test')).toMatchObject({ access: true, admin: true });
  },
};

/** Upload opens the file picker and hands the chosen file over; the image shows at once. No crop, no edit. */
export const UploadsAPhoto: Story = {
  args: { mode: 'new' },
  play: async ({ args }) => {
    const dialog = await body().findByRole('dialog', { name: 'User' });
    const input = dialog.querySelector<HTMLInputElement>('input[type="file"]')!;
    await expect(input).toHaveAttribute('accept', 'image/*');
    /* The button is what opens the picker: it is named for what it does. */
    await expect(within(dialog).getByRole('button', { name: 'Upload profile photo' })).toBeVisible();

    const file = new File(['(pretend this is a photo)'], 'ada.png', { type: 'image/png' });
    await userEvent.upload(input, file);
    await expect(args.onUploadAvatar).toHaveBeenCalledWith(file);
    await waitFor(() => expect(dialog.querySelector('img')?.getAttribute('src')).toMatch(/^blob:/));
    /* A photo is there: Upload becomes Change, and Remove appears; Remove puts Upload back and keeps focus. */
    await expect(await within(dialog).findByRole('button', { name: 'Change profile photo' })).toBeVisible();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Remove profile photo' }));
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Upload profile photo' })).toHaveFocus());
    await expect(within(dialog).queryByRole('button', { name: 'Remove profile photo' })).toBeNull();
    /* Choosing again is not a removal: the draft that is submitted says nothing was removed. */
    await userEvent.upload(input, file);
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Name' }), 'Ada');
    await userEvent.type(within(dialog).getByRole('textbox', { name: 'Email' }), 'ada@vdm.technology');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalled());
    await expect(args.onSubmit).not.toHaveBeenCalledWith(expect.objectContaining({ avatarRemoved: true }));
  },
};

/** What only the server knows, shown under the field. */
export const ServerErrors: Story = {
  args: {
    mode: 'edit',
    domains: JOHN_DOMAINS,
    initial: { name: 'John', email: 'john@vdm.technology', status: 'Approved', proficiency: 'Junior', capacityPoints: 10 },
    errors: { email: 'That email address is already in use.' },
  },
  play: async () => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    await expect(d.getByText('That email address is already in use.')).toBeVisible();
    await expect(d.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true');
  },
};

/** While Submit is in flight, the button spins and every field is locked. */
export const Submitting: Story = {
  args: {
    mode: 'edit',
    domains: JOHN_DOMAINS,
    initial: { name: 'John', email: 'john@vdm.technology', status: 'Approved', proficiency: 'Junior', capacityPoints: 10 },
    submitting: true,
  },
  play: async () => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    await expect(d.getByRole('button', { name: 'Submit' })).toHaveAttribute('aria-busy', 'true');
    await expect(d.getByRole('textbox', { name: 'Name' })).toBeDisabled();
    await expect(d.getByRole('combobox', { name: 'Status' })).toBeDisabled();
    await expect(d.getByRole('checkbox', { name: 'Product access' })).toBeDisabled();
  },
};

/** Closed and opened again, it starts over from what it was given — nothing typed last time survives. */
export const ResetsWhenReopened: Story = {
  args: { mode: 'new' },
  render: (args) => {
    const [open, setOpen] = React.useState(true);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Add Account</Button>
        <UserAccountModal {...args} open={open} onClose={() => setOpen(false)} />
      </>
    );
  },
  play: async () => {
    await body().findByRole('dialog', { name: 'User' });
    const name = () => within(body().getByRole('dialog', { name: 'User' })).getByRole('textbox', { name: 'Name' });
    await userEvent.type(name(), 'Ada');
    await expect(name()).toHaveValue('Ada');
    await userEvent.click(body().getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(body().queryByRole('dialog')).toBeNull());
    await userEvent.click(body().getByRole('button', { name: 'Add Account' }));
    await expect(name()).toHaveValue('');
  },
};

/** Tokens only, so dark comes for free. */
export const DarkTheme: Story = {
  ...EditUser,
  globals: { theme: 'dark' },
  play: undefined,
};

const ROLES = [
  { value: 'junior', label: 'Junior Product Designer' },
  { value: 'designer', label: 'Product Designer' },
  { value: 'senior', label: 'Senior Product Designer' },
];

/** The Settings Users tab's dialog: a Roles checklist stands in for Proficiency and the Domain Access table. Ticking is the user's draft. */
export const WithRoles: Story = {
  args: {
    mode: 'edit',
    domains: undefined,
    roles: ROLES,
    proficiencyOptions: undefined,
    initial: { name: 'John', email: 'john@vdm.technology', status: 'Approved', capacityPoints: 10, roles: ['senior'] },
  },
  play: async ({ args }) => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    await expect(d.queryByRole('heading', { name: 'Domain Access & Admin Rights' })).toBeNull();
    /* Roles only: the roles carry seniority, so there is no Proficiency. */
    await expect(d.queryByRole('combobox', { name: 'Proficiency' })).toBeNull();
    await expect(d.getByRole('group', { name: 'Roles' })).toBeVisible();
    await expect(d.getByRole('checkbox', { name: 'Senior Product Designer' })).toBeChecked();
    await userEvent.click(d.getByRole('checkbox', { name: 'Product Designer' }));
    await userEvent.click(d.getByRole('checkbox', { name: 'Senior Product Designer' }));
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ roles: ['designer'] })));
  },
};

const PHOTO = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/** Remove takes effect on Submit: it clears the picture in the dialog, and the draft says `avatarRemoved`. Focus lands on the button that is left. */
export const RemovePhotoOnSubmit: Story = {
  args: {
    mode: 'edit',
    title: 'John',
    initial: { name: 'John', email: 'john@vdm.technology', avatarSrc: PHOTO },
  },
  play: async ({ args }) => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    await expect(d.getByRole('button', { name: 'Change profile photo' })).toBeVisible();
    await userEvent.click(d.getByRole('button', { name: 'Remove profile photo' }));
    /* No photo: Upload, and no Remove — and focus did not fall to the page. Nothing has been sent yet. */
    await waitFor(() => expect(d.getByRole('button', { name: 'Upload profile photo' })).toHaveFocus());
    await expect(d.queryByRole('button', { name: 'Remove profile photo' })).toBeNull();
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ avatarRemoved: true })));
  },
};

/** Cancel undoes a removal: closing without Submit sends nothing, and the photo is back the next time the dialog opens. */
export const RemovePhotoThenClose: Story = {
  args: { mode: 'edit', title: 'John', initial: { name: 'John', email: 'john@vdm.technology', avatarSrc: PHOTO } },
  render: function Reopens(args) {
    const [open, setOpen] = React.useState(true);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Open again
        </button>
        <UserAccountModal {...args} open={open} onClose={() => setOpen(false)} />
      </>
    );
  },
  play: async ({ args }) => {
    const first = within(await body().findByRole('dialog', { name: 'John' }));
    await userEvent.click(first.getByRole('button', { name: 'Remove profile photo' }));
    await userEvent.click(first.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(body().queryByRole('dialog')).toBeNull());
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await userEvent.click(body().getByRole('button', { name: 'Open again' }));
    const again = within(await body().findByRole('dialog', { name: 'John' }));
    await expect(again.getByRole('button', { name: 'Remove profile photo' })).toBeVisible();
  },
};

/* ---- Project Manager: VCP v2, Figma section 2394:2471 (01–04, 08, 09), called final 9 Dec 2026 ---- */

/* The Super Admin's Projects list, as Figma 02 draws it. */
const PROJECTS = ['VCP', 'OfferPump', 'WHU', 'NT', 'CAF', 'QA1000', 'SelfieCash'];
const JOHN = { name: 'John', email: 'john@vdm.technology', status: 'Approved', proficiency: 'Junior', capacityPoints: 10 };
/* Sarah, Figma 09: an Admin in Product, a User in BESA Content. */
const SARAH_DOMAINS = DOMAINS.map((d) =>
  d.id === 'product' ? { ...d, access: true, admin: true } : d.id === 'content' ? { ...d, access: true } : d,
);
/* The field's trigger, found by its label. */
const projectsField = (d: ReturnType<typeof within>) => d.getByRole('button', { name: /^Projects they manage/ });
/*
 * axe (run on every story after its play) reads a label that is scrolled out of the dialog's body as hidden, and then calls the
 * switch "labelled by its description only" (label-title-only). A screen reader names it either way. So each story here ends
 * with the switch in view, where a person would be looking at it.
 */
const showSwitch = async (d: ReturnType<typeof within>) =>
  d.getByRole('switch', { name: 'Project Manager' }).scrollIntoView({ block: 'center' });
/* A click away closes the list. */
const clickAway = (d: ReturnType<typeof within>) => userEvent.click(d.getByText('Admin rights on the Added Values of the projects they manage.'));

/** Figma 01: with `projectOptions`, a **Project Manager** switch under the domain table, off. Off, there is no projects field. */
export const ProjectManagerOff: Story = {
  args: { mode: 'edit', domains: JOHN_DOMAINS, initial: JOHN, projectOptions: PROJECTS },
  play: async () => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    const toggle = d.getByRole('switch', { name: 'Project Manager' });
    await expect(toggle).not.toBeChecked();
    /* Named by its heading, described by the line under it: said once each. */
    await expect(toggle).toHaveAccessibleDescription('Admin rights on the Added Values of the projects they manage.');
    await expect(d.queryByText('Projects they manage')).toBeNull();
    await showSwitch(d);
  },
};

/** Figma 02–03: switched on, **Projects they manage** appears; two picks show as tags, and Submit sends them. */
export const ProjectManagerOn: Story = {
  args: { mode: 'edit', domains: JOHN_DOMAINS, initial: JOHN, projectOptions: PROJECTS },
  play: async ({ args }) => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    await userEvent.click(d.getByRole('switch', { name: 'Project Manager' }));
    const field = projectsField(d);
    /* Where the projects count, from the domain table: John opens Product as a User. */
    await expect(d.getByText('In the domains John can open: Product. What a Project Manager can do is set on the Permissions page.')).toBeVisible();
    await userEvent.click(field);
    await userEvent.click(d.getByRole('option', { name: 'VCP' }));
    await userEvent.click(d.getByRole('option', { name: 'OfferPump' }));
    await clickAway(d);
    await expect(d.getByRole('button', { name: 'Remove VCP' })).toBeVisible();
    await expect(d.getByRole('button', { name: 'Remove OfferPump' })).toBeVisible();
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ projectManager: true, projects: ['VCP', 'OfferPump'] })),
    );
    await showSwitch(d);
  },
};

/**
 * Figma 04: on, with no project, Submit is blocked. The field says “Choose at least one project.” (the helper stays under it),
 * focus goes to it, and `onInvalid('missing-projects')` is where the page raises `toast(missingInput('project', 'select-any'))`.
 * A Project Manager whose last project was deleted opens like this (decided 9 Dec 2026).
 */
export const ProjectManagerNeedsAProject: Story = {
  args: {
    mode: 'edit',
    domains: JOHN_DOMAINS,
    initial: { ...JOHN, projectManager: true, projects: [] },
    projectOptions: PROJECTS,
    onInvalid: fn(),
  },
  play: async ({ args }) => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));
    await expect(await d.findByText('Choose at least one project.')).toBeVisible();
    await expect(d.getByText(/^In the domains John can open: Product\./)).toBeVisible();
    await expect(args.onInvalid).toHaveBeenCalledWith('missing-projects');
    await expect(args.onSubmit).not.toHaveBeenCalled();
    const field = projectsField(d);
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(field).toHaveFocus());
    /* A second Submit moves focus back to it too. */
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(field).toHaveFocus());
    /* A pick clears the error. */
    await userEvent.click(field);
    await userEvent.click(d.getByRole('option', { name: 'WHU' }));
    await expect(d.queryByText('Choose at least one project.')).toBeNull();
    await showSwitch(d);
  },
};

/**
 * Figma 09: an Admin can be a Project Manager too. Admin wins where they are an Admin, so the helper says the projects count
 * where they are a User, and that being an Admin already covers every AV in Product. It follows the table as it is ticked.
 */
export const AdminAndProjectManager: Story = {
  args: {
    mode: 'edit',
    domains: SARAH_DOMAINS,
    initial: { name: 'Sarah', email: 'sarah@vdm.technology', status: 'Approved', proficiency: 'Junior', capacityPoints: 10, projectManager: true, projects: ['WHU'] },
    projectOptions: PROJECTS,
  },
  play: async () => {
    const d = within(await body().findByRole('dialog', { name: 'Sarah' }));
    await expect(d.getByRole('switch', { name: 'Project Manager' })).toBeChecked();
    await expect(d.getByRole('button', { name: 'Remove WHU' })).toBeVisible();
    await expect(
      d.getByText(
        'In the domains Sarah can open as a User: BESA Content. In Product Sarah is an Admin, which already covers every AV there. ' +
          'What a Project Manager can do is set on the Permissions page.',
      ),
    ).toBeVisible();
    /* No longer an Admin in Product: the projects count there too. */
    await userEvent.click(d.getByRole('checkbox', { name: 'Product admin' }));
    await expect(d.getByText(/^In the domains Sarah can open: Product and BESA Content\./)).toBeVisible();
    await showSwitch(d);
  },
};

/** Figma 08: Add New User has the same switch and field, under the domain table, with the same rule. */
export const AddNewUserAsProjectManager: Story = {
  args: { mode: 'new', domains: JOHN_DOMAINS, projectOptions: PROJECTS },
  play: async ({ args }) => {
    const d = within(await body().findByRole('dialog', { name: 'User' }));
    await userEvent.type(d.getByRole('textbox', { name: 'Name' }), 'Anna');
    await userEvent.type(d.getByRole('textbox', { name: 'Email' }), 'anna@vdm.technology');
    await userEvent.click(d.getByRole('switch', { name: 'Project Manager' }));
    await expect(d.getByText(/^In the domains Anna can open: Product\./)).toBeVisible();
    await userEvent.click(projectsField(d));
    await userEvent.click(d.getByRole('option', { name: 'VCP' }));
    await clickAway(d);
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Anna', projectManager: true, projects: ['VCP'] })),
    );
    await showSwitch(d);
  },
};

/** Off keeps the picks while the dialog is open (on again brings them back), and Submit sends no projects while it is off. */
export const ProjectManagerSwitchedOff: Story = {
  args: {
    mode: 'edit',
    domains: JOHN_DOMAINS,
    initial: { ...JOHN, projectManager: true, projects: ['VCP'] },
    projectOptions: PROJECTS,
  },
  play: async ({ args }) => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    const toggle = d.getByRole('switch', { name: 'Project Manager' });
    await userEvent.click(toggle);
    await expect(d.queryByRole('button', { name: 'Remove VCP' })).toBeNull();
    await userEvent.click(toggle);
    await expect(d.getByRole('button', { name: 'Remove VCP' })).toBeVisible();
    await userEvent.click(toggle);
    await userEvent.click(d.getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(args.onSubmit).toHaveBeenCalledWith(expect.objectContaining({ projectManager: false, projects: [] })),
    );
    await showSwitch(d);
  },
};

/** The Settings Users tab's dialog (`roles`) has no domain table, so no Project Manager switch either. */
export const NoProjectManagerWithRoles: Story = {
  args: { ...WithRoles.args, projectOptions: PROJECTS },
  play: async () => {
    const d = within(await body().findByRole('dialog', { name: 'John' }));
    await expect(d.queryByRole('switch', { name: 'Project Manager' })).toBeNull();
  },
};

/** Sarah's dialog in the dark theme: tokens only, so it comes for free. */
export const ProjectManagerDarkTheme: Story = {
  ...AdminAndProjectManager,
  globals: { theme: 'dark' },
  play: async () => showSwitch(within(await body().findByRole('dialog', { name: 'Sarah' }))),
};

