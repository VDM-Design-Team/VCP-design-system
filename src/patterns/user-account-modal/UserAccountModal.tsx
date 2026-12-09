import * as React from 'react';
import { Avatar } from '../../atoms/avatar';
import { Button } from '../../atoms/button';
import { Checkbox } from '../../atoms/checkbox';
import { Divider } from '../../atoms/divider';
import { Input } from '../../atoms/input';
import { Select, type SelectOption } from '../../atoms/select';
import { Stepper } from '../../atoms/stepper';
import { DomainAccessTable, domainRole, type DomainAccessRow } from '../../components/domain-access-table';
import { Field } from '../../components/field';
import { Modal, ModalCancel, ModalConfirm } from '../../components/modal';
import { ModuleRow } from '../../components/module-row';
import { SearchSelect, type SearchSelectOption } from '../../components/search-select';
import { focusFirstInvalid } from '../../lib/focus-first-invalid';

/**
 * UserAccountModal — adds a user, or edits one, from the Accounts page. Built to Figma's `Accounts_Page_User_Modal`
 * (`Type=Existing User`, "Edit User", and the empty "Add New User").
 *
 * One dialog, two modes (`mode`):
 *
 * - **`new`** — the title reads "User", the fields start empty, and there is no Capacity Points.
 * - **`edit`** — the title is the user's name, the fields start filled, and **Capacity Points** appears with its own
 *   **Save** beside it (Figma draws it so: the points save on their own, apart from Submit — `onSaveCapacity`).
 *
 * Both have the same body: a photo with **Upload**, **Status**, **Name**, **Email**, **Proficiency**, then the
 * "Domain Access & Admin Rights" table (`DomainAccessTable`), and **Submit**. (With `roles`, below, a Roles checklist stands in for
 * Proficiency and the table.)
 *
 * - **Upload** opens the browser's file picker and hands the file to `onUploadAvatar`; the chosen image shows at once.
 *   There is no crop or edit.
 * - **The photo's buttons** are **Upload** while there is no photo, and **Change** and **Remove** once there is one (a chosen image
 *   counts at once). **Remove takes effect on Submit**: it clears the picture in the dialog and the draft says `avatarRemoved: true`,
 *   so Cancel undoes it and there is no confirm step (decided with design, 6 Nov 2026). Nothing is deleted until the page saves.
 * - **The two selects read regular weight** (`emphasis="regular"`), like the Name and Email inputs beside them — Figma draws all four
 *   the same, and a form of mixed weights looks uneven.
 * - **Status and Proficiency are lists the page passes in** (`statusOptions`, `proficiencyOptions`): what they are is the
 *   product's, not this dialog's.
 * - **It keeps its own draft**, reset each time it opens from `initial` and `domains`. Submit hands the whole draft to
 *   `onSubmit` — it saves nothing itself. Name and Email are required, and Email must look like one: Submit says what is
 *   wrong under the field and does not go through. `errors` adds what only the server knows ("That email is already
 *   in use").
 *
 * **It is the Settings Users tab's dialog too** (Figma's "Create New User" / "View User"):
 *
 * - **`roles`** swaps the Domain Access table for a **Roles** checklist (`draft.roles`, the ticked values). Pass `roles` and the table
 *   goes; pass `domains` and the checklist goes. **With `roles` there is no Proficiency field**: the roles carry seniority (decided
 *   with design, 6 Nov 2026).
 * - **Status is one list everywhere**: pass `ACCOUNT_STATUS_OPTIONS` (Approved, Pending, Inactive) from `AccountStatusTag`, the owner
 *   of account statuses.
 *
 * **A Project Manager** (VCP v2, Figma `Project Manager` section 2394:2471, called final 9 Dec 2026). Pass `projectOptions`, the
 * Super Admin's Projects list, and a **Project Manager** switch shows under the domain table, in both modes. While it is on,
 * **Projects they manage** shows under it: several picks, each a tag with ✕. A Project Manager has Admin rights on the AVs of those
 * projects, in the domains they can open, as far as the Permissions page allows.
 *
 * - **The helper under the projects says where they count**, from the domain table as it is ticked now: the domains this person can
 *   open as a User, and where they are already an Admin ("which already covers every AV there": Admin wins).
 * - **On, with no project, Submit is blocked**: "Choose at least one project." under the field, focus on it, and `onInvalid('missing-projects')`,
 *   where the page raises `toast(missingInput('project', 'select-any'))`. A Project Manager whose last project was deleted comes back
 *   on with none, and is asked the same at the next Submit (decided 9 Dec 2026).
 * - **Off keeps the picks while the dialog is open**, so turning it back on brings them back; Submit sends `projects: []` while it is off.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */

export interface UserAccountDraft {
  status: string;
  name: string;
  email: string;
  proficiency: string;
  /** Edit mode only; `null` while none is set. */
  capacityPoints: number | null;
  /** What the user can do in each domain. Empty when the dialog has `roles` instead. */
  access: DomainAccessRow[];
  /** The ticked roles' values, when the dialog has `roles`. Left out when it has `domains` instead. */
  roles?: string[];
  /** Remove was pressed and no new photo was chosen: the page deletes the photo when it saves. Left out otherwise. */
  avatarRemoved?: boolean;
  /** The Project Manager switch, when the dialog has `projectOptions`. Left out otherwise. */
  projectManager?: boolean;
  /** The projects they manage (the options' values), when the dialog has `projectOptions`. Submit sends `[]` while the switch is off. */
  projects?: string[];
}

export interface UserRoleOption {
  value: string;
  label: string;
}

export type UserAccountField = 'status' | 'name' | 'email' | 'proficiency' | 'projects';

/** Why Submit did not go through, for the page's toast: `missing-projects` is the Project Manager switch on with no project. */
export type UserAccountInvalid = 'missing-projects';

export interface UserAccountModalProps {
  open: boolean;
  onClose: () => void;
  /** `new` ("Add New User") or `edit` (an existing user). */
  mode?: 'new' | 'edit';
  /** The starting values, for `edit`. The modal keeps its own draft, reset each time it opens. */
  initial?: Partial<Omit<UserAccountDraft, 'access'>> & { avatarSrc?: string };
  /** The domains, with what the user can do in each: the Domain Access & Admin Rights table. */
  domains?: readonly DomainAccessRow[];
  /** The roles a user can hold: a Roles checklist instead of the domain table. Which are ticked is `initial.roles`. */
  roles?: readonly UserRoleOption[];
  /** The Status list. Pass `ACCOUNT_STATUS_OPTIONS` (from `AccountStatusTag`), so the dialog and the tables agree. */
  statusOptions: ReadonlyArray<string | SelectOption>;
  /** The Proficiency list. Not needed with `roles`, which shows no Proficiency. */
  proficiencyOptions?: ReadonlyArray<string | SelectOption>;
  /** Submit, once Name and Email are valid. Gets the whole draft; saves nothing itself. */
  onSubmit: (draft: UserAccountDraft) => void;
  /** Edit only: the Save beside Capacity Points, which saves the points alone. */
  onSaveCapacity?: (points: number | null) => void;
  /** A photo was chosen. There is no crop. */
  onUploadAvatar?: (file: File) => void;
  /** Submit is in flight: the button spins and the dialog's fields lock. */
  submitting?: boolean;
  /** What only the server knows, per field — shown under it. */
  errors?: Partial<Record<UserAccountField, string>>;
  /** The title. Defaults to the user's name (edit) or "User" (new). */
  title?: string;
  /**
   * The projects a Project Manager can manage: the Super Admin's Projects list. Pass it and the **Project Manager** switch shows
   * under the domain table, with **Projects they manage** while it is on. Not with `roles`. Who is one, and for which projects, is
   * `initial.projectManager` and `initial.projects`.
   */
  projectOptions?: ReadonlyArray<string | SearchSelectOption>;
  /**
   * Submit did not go through for a reason the page says with a toast. `'missing-projects'`: the switch is on and no project is
   * chosen; raise `toast(missingInput('project', 'select-any'))`. The field says it too, and has focus.
   */
  onInvalid?: (reason: UserAccountInvalid) => void;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* "Product", "Product and QA", "Product, QA and Partners". */
const inWords = (names: readonly string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

/**
 * Where a Project Manager's projects count, from the domain table as it is ticked now (Figma 03 and 09): the domains they can open
 * as a User, and where they are already an Admin, which covers every AV there.
 */
function projectManagerHelp(name: string, access: readonly DomainAccessRow[]): string {
  const who = name.trim() || 'this user';
  const asUser = access.filter((row) => domainRole(row) === 'user').map((row) => row.domain);
  const asAdmin = access.filter((row) => domainRole(row) === 'admin').map((row) => row.domain);
  const permissions = 'What a Project Manager can do is set on the Permissions page.';
  const admin = asAdmin.length ? `In ${inWords(asAdmin)} ${who} is an Admin, which already covers every AV there.` : '';
  if (asUser.length && !asAdmin.length) return `In the domains ${who} can open: ${inWords(asUser)}. ${permissions}`;
  if (asUser.length) return `In the domains ${who} can open as a User: ${inWords(asUser)}. ${admin} ${permissions}`;
  if (asAdmin.length) return `${admin} The projects count only where ${who} is a User. ${permissions}`;
  return `${who.charAt(0).toUpperCase()}${who.slice(1)} can’t open any domain yet. The projects count only in the domains ${who} can open. ${permissions}`;
}

const blank = (
  initial: UserAccountModalProps['initial'],
  withRoles: boolean,
  withProjects: boolean,
): Omit<UserAccountDraft, 'access'> => ({
  ...(withRoles ? { roles: initial?.roles ?? [] } : {}),
  ...(withProjects ? { projectManager: initial?.projectManager ?? false, projects: [...(initial?.projects ?? [])] } : {}),
  status: initial?.status ?? '',
  name: initial?.name ?? '',
  email: initial?.email ?? '',
  proficiency: initial?.proficiency ?? '',
  capacityPoints: initial?.capacityPoints ?? null,
});

export function UserAccountModal({
  open,
  onClose,
  mode = 'new',
  initial,
  domains = [],
  roles,
  statusOptions,
  proficiencyOptions = [],
  onSubmit,
  onSaveCapacity,
  onUploadAvatar,
  submitting,
  errors,
  title,
  projectOptions,
  onInvalid,
}: UserAccountModalProps) {
  /* The Project Manager switch belongs with the domain table: a Roles checklist (Settings) has neither. */
  const withProjects = Boolean(projectOptions) && !roles;
  const [draft, setDraft] = React.useState<UserAccountDraft>(() => ({
    ...blank(initial, Boolean(roles), withProjects),
    access: [...domains],
  }));
  const [photo, setPhoto] = React.useState<string | undefined>(undefined);
  const [removed, setRemoved] = React.useState(false);
  const [invalid, setInvalid] = React.useState<Partial<Record<'name' | 'email' | 'projects', string>>>({});
  const fileInput = React.useRef<HTMLInputElement>(null);
  const photoButton = React.useRef<HTMLButtonElement>(null);
  const nameInput = React.useRef<HTMLInputElement>(null);
  const emailInput = React.useRef<HTMLInputElement>(null);
  const form = React.useRef<HTMLFormElement>(null);
  /* Counts Submits blocked on the projects: each one moves focus to the field once its error has rendered. */
  const [focusProjects, setFocusProjects] = React.useState(0);
  const helpId = React.useId();

  /* Each time it opens, start again from what it was given. */
  React.useEffect(() => {
    if (!open) return;
    setDraft({ ...blank(initial, Boolean(roles), withProjects), access: [...domains] });
    setPhoto(undefined);
    setRemoved(false);
    setInvalid({});
    /* On open only: a new `initial` object on every render must not wipe what is being typed. */
  }, [open]); // eslint-disable-line

  /* The projects' error is on the page now (`aria-invalid` on the field): focus it. */
  React.useEffect(() => {
    if (focusProjects) focusFirstInvalid(form.current);
  }, [focusProjects]);

  /* A chosen photo is shown from a local URL; let go of it when it is replaced or the dialog goes. */
  React.useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo);
  }, [photo]);

  const set = <K extends keyof UserAccountDraft>(key: K, value: UserAccountDraft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    /* Fixing a field clears what was said about it. Turning the switch off takes the projects' field, and its error, away. */
    if (key === 'name' || key === 'email' || key === 'projects') setInvalid((i) => ({ ...i, [key]: undefined }));
    if (key === 'projectManager' && !value) setInvalid((i) => ({ ...i, projects: undefined }));
  };
  const setAccess = (id: DomainAccessRow['id'], patch: Partial<DomainAccessRow>) =>
    setDraft((d) => ({ ...d, access: d.access.map((row) => (row.id === id ? { ...row, ...patch } : row)) }));

  const submit = () => {
    const next: typeof invalid = {};
    if (!draft.name.trim()) next.name = 'Enter a name.';
    if (!draft.email.trim()) next.email = 'Enter an email address.';
    else if (!EMAIL.test(draft.email.trim())) next.email = 'Enter a valid email address, like name@company.com.';
    if (withProjects && draft.projectManager && !draft.projects?.length) next.projects = 'Choose at least one project.';
    setInvalid(next);
    /* The page's toast says what is missing (`missingInput('project', 'select-any')`), beside the field's own error. */
    if (next.projects) onInvalid?.('missing-projects');
    /* Not through: hand focus to the first field that needs fixing. */
    if (next.name) return nameInput.current?.focus();
    if (next.email) return emailInput.current?.focus();
    if (next.projects) return setFocusProjects((n) => n + 1);
    onSubmit({
      ...draft,
      name: draft.name.trim(),
      email: draft.email.trim(),
      /* Off sends no projects: the picks are only kept while the dialog is open, so turning it back on brings them back. */
      ...(withProjects ? { projects: draft.projectManager ? draft.projects : [] } : {}),
      /* A removed photo goes with the draft, so nothing is deleted unless this is saved. A newly chosen one is not a removal. */
      ...(removed ? { avatarRemoved: true } : {}),
    });
  };

  const setRole = (value: string, on: boolean) =>
    setDraft((d) => {
      const ticked = d.roles ?? [];
      return { ...d, roles: on ? [...ticked, value] : ticked.filter((role) => role !== value) };
    });

  const shownPhoto = removed ? photo : (photo ?? initial?.avatarSrc);
  const message = (field: UserAccountField) => errors?.[field] ?? invalid[field as 'name' | 'email' | 'projects'];
  const locked = Boolean(submitting);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title ?? (mode === 'edit' ? initial?.name || 'User' : 'User')}
      size="lg"
      footer={
        <ModalConfirm loading={submitting} onClick={submit}>
          Submit
        </ModalConfirm>
      }
    >
      <form
        ref={form}
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="flex items-center gap-4">
          {/* The name is a field right here, so the photo is decoration. */}
          <Avatar size="3xl" name={draft.name} src={shownPhoto} />
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setPhoto(URL.createObjectURL(file));
              setRemoved(false);
              onUploadAvatar?.(file);
              /* So choosing the same file again still fires. */
              event.target.value = '';
            }}
          />
          <Button
            ref={photoButton}
            variant="secondary"
            size="sm"
            type="button"
            disabled={locked}
            aria-label={shownPhoto ? 'Change profile photo' : 'Upload profile photo'}
            onClick={() => fileInput.current?.click()}
          >
            {shownPhoto ? 'Change' : 'Upload'}
          </Button>
          {shownPhoto && (
            <Button
              variant="secondary"
              size="sm"
              type="button"
              disabled={locked}
              aria-label="Remove profile photo"
              onClick={() => {
                /* In the dialog only: the draft carries it to Submit, and Cancel undoes it. */
                setPhoto(undefined);
                setRemoved(true);
                /* The button that had focus is gone: Upload is what took its place. */
                photoButton.current?.focus();
              }}
            >
              Remove
            </Button>
          )}
        </div>

        <Field label="Status" error={message('status')}>
          <Select
            fullWidth
            emphasis="regular"
            placeholder="Select status"
            options={statusOptions}
            value={draft.status}
            disabled={locked}
            onChange={(status) => set('status', status)}
          />
        </Field>
        <Field label="Name" error={message('name')}>
          <Input
            ref={nameInput}
            fullWidth
            autoComplete="off"
            value={draft.name}
            disabled={locked}
            onChange={(event) => set('name', event.target.value)}
          />
        </Field>
        <Field label="Email" error={message('email')}>
          <Input
            ref={emailInput}
            fullWidth
            type="email"
            autoComplete="off"
            value={draft.email}
            disabled={locked}
            onChange={(event) => set('email', event.target.value)}
          />
        </Field>
        {/* With a Roles checklist the roles carry seniority, so there is no Proficiency. */}
        {!roles && (
          <Field label="Proficiency" error={message('proficiency')}>
            <Select
              fullWidth
              emphasis="regular"
              placeholder="Select proficiency"
              options={proficiencyOptions}
              value={draft.proficiency}
              disabled={locked}
              onChange={(proficiency) => set('proficiency', proficiency)}
            />
          </Field>
        )}

        {mode === 'edit' && (
          <div className="flex flex-col gap-1.5">
            <span className="text-body-sm-semibold text-text-primary">
              Capacity Points
            </span>
            <div className="flex items-center gap-2">
              <Stepper
                variant="up-down"
                label="Capacity Points"
                placeholder="Set points"
                value={draft.capacityPoints}
                max={9999}
                disabled={locked}
                onChange={(points) => set('capacityPoints', points)}
                onClear={() => set('capacityPoints', null)}
              />
              <Button
                size="sm"
                type="button"
                disabled={locked}
                aria-describedby={helpId}
                onClick={() => onSaveCapacity?.(draft.capacityPoints)}
              >
                Save
              </Button>
            </div>
            <p id={helpId} className="m-0 text-caption-md-regular text-text-tertiary">
              Points allocated for this user in the current domain.
            </p>
          </div>
        )}

        {roles && (
          <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
            <legend className="mb-3 p-0 text-body-sm-semibold text-text-primary">Roles</legend>
            {roles.map((role) => (
              <Checkbox
                key={role.value}
                label={role.label}
                checked={(draft.roles ?? []).includes(role.value)}
                disabled={locked}
                onChange={(on) => setRole(role.value, on)}
              />
            ))}
          </fieldset>
        )}

        {!roles && <Divider />}

        {!roles && (
          <section aria-labelledby="domain-access-heading" className="flex flex-col gap-2">
            <h3 id="domain-access-heading" className="m-0 text-body-lg-medium text-text-primary">
              Domain Access &amp; Admin Rights
            </h3>
            <DomainAccessTable
              rows={draft.access}
              disabled={locked}
              onAccessChange={(id, access) => setAccess(id, { access })}
              onAdminChange={(id, admin) => setAccess(id, { admin })}
            />
          </section>
        )}

        {withProjects && (
          <>
            <Divider />
            {/* The switch is named by the title and described by the line under it; the row draws the rule under itself. Its own 16
                above and below is Figma 09's spacing (review of #561, 9 Dec 2026): don't squeeze it. */}
            <ModuleRow
              title="Project Manager"
              description="Admin rights on the Added Values of the projects they manage."
              checked={Boolean(draft.projectManager)}
              disabled={locked}
              onChange={(on) => set('projectManager', on)}
            />
            {draft.projectManager && (
              <>
                {/* Figma 04 shows the error and the helper both: the error is the select's own (under it, and in its
                    `aria-describedby`), so the helper stays under the error rather than being replaced by it. */}
                <Field label="Projects they manage" helper={projectManagerHelp(draft.name, draft.access)}>
                  <SearchSelect
                    error={message('projects')}
                    multiple
                    display="tags"
                    fullWidth
                    emphasis="regular"
                    placeholder="Choose projects"
                    searchPlaceholder="Search projects"
                    options={projectOptions}
                    value={draft.projects ?? []}
                    disabled={locked}
                    onChange={(projects) => set('projects', projects)}
                  />
                </Field>
              </>
            )}
          </>
        )}
      </form>
    </Modal>
  );
}
