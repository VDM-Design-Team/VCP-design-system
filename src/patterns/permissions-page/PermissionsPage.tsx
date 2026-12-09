import * as React from 'react';
import { cn } from '../../lib/cn';
import {
  PROJECT_MANAGER_RIGHTS,
  type ProjectManagerRight,
  type ProjectManagerRightGroup,
  type ProjectManagerRights,
} from '../../lib/project-manager-rights';
import { PageTitle } from '../../components/page-title';
import { PermissionsTable } from '../../components/permissions-table';
import { SaveBar } from '../../components/save-bar';

/**
 * PermissionsPage — the Super Admin's Permissions page: what a **Project Manager** can do on the Added Values of the projects they
 * manage, one list for all of them, under one save bar. It goes in `AppShell`'s `page` slot, behind the **Permissions** row of the Super
 * Admin's rail (under Accounts). Built to Figma's Project Manager section (VCP Pages - Flows, 2394:2471, screens 05 and 06, called final
 * 9 Dec 2026) and the FigJam flow Admin · 08.
 *
 * **What it guarantees:**
 *
 * - **The rights are the owned list** (`PROJECT_MANAGER_RIGHTS`, ten in five groups, in Figma's words); Admins always have each one, so
 *   their column is a lock and "Always". The default, until a Super Admin changes it, is `PROJECT_MANAGER_DEFAULT_RIGHTS`: everything
 *   except Delete AVs.
 * - **Nothing changes until Save Changes**: the page holds a draft, and the bar counts every switch that differs from what is saved
 *   (Figma 06: "1 unsaved change"). Saving applies to every Project Manager at once.
 * - **Cancel puts every switch back** to what is saved and stays on the page (there is no list to go back to). With nothing changed it
 *   does nothing.
 * - **Leaving with unsaved changes is asked**: the browser asks before the tab closes, and `onDirtyChange` reports the state so the app
 *   asks the system's leave question (`ConfirmModal` with `confirmations.leavePage()`) before the sidebar takes the person elsewhere, as
 *   on Domain settings.
 * - **Focus is never dropped.** Save Changes stays focusable when there is nothing left to save, and Cancel stays where it is.
 *
 * **What it leaves to the app:** the data, the save **and the toasts**. Saved: update `rights` and show `toast(changesSaved())`.
 * Failed: leave `rights` alone (the edits stay) and show a critical toast. `onSave` may return a promise: Save Changes spins until it
 * settles.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the token in
 * `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface PermissionsPageProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  /** What is saved: each right on or off. Controlled: after a save, pass the new rights. */
  rights: ProjectManagerRights;
  /** Save Changes: every right, as it should be saved. May return a promise. */
  onSave: (next: ProjectManagerRights) => void | Promise<unknown>;
  /** A save is in flight, when the app tracks it itself rather than returning a promise. */
  saving?: boolean;
  /** Whether there are unsaved changes, and how many, each time that changes: for the app's own leave question. */
  onDirtyChange?: (dirty: boolean, changes: number) => void;
  /** The page's `h1`. */
  title?: string;
  /** The rights, in groups. Default: the owned list, `PROJECT_MANAGER_RIGHTS`. */
  groups?: readonly ProjectManagerRightGroup[];
}

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === 'object' && value !== null && typeof (value as PromiseLike<unknown>).then === 'function';

const ids = (groups: readonly ProjectManagerRightGroup[]) => groups.flatMap((g) => g.rights.map((r) => r.id));

/** Each switch that differs from what is saved. */
const countChanges = (saved: ProjectManagerRights, draft: ProjectManagerRights, groups: readonly ProjectManagerRightGroup[]) =>
  ids(groups).filter((id) => Boolean(draft[id]) !== Boolean(saved[id])).length;

export function PermissionsPage({
  className,
  rights,
  onSave,
  saving: savingProp = false,
  onDirtyChange,
  title = 'Permissions',
  groups = PROJECT_MANAGER_RIGHTS,
  ...props
}: PermissionsPageProps) {
  const headingId = React.useId();

  /* When the saved rights change (a save landed, or they loaded late) a draft with no edits follows them; a draft with edits keeps
     them. */
  const [draft, setDraft] = React.useState<ProjectManagerRights>(rights);
  const [base, setBase] = React.useState(rights);
  if (base !== rights) {
    setBase(rights);
    if (countChanges(base, draft, groups) === 0) setDraft(rights);
  }

  const changes = countChanges(rights, draft, groups);
  const dirty = changes > 0;
  const [pending, setPending] = React.useState(false);
  const saving = savingProp || pending;

  /* The dirty report, each time it changes, through a ref so a fresh callback each render does not re-fire it. */
  const report = React.useRef(onDirtyChange);
  React.useEffect(() => {
    report.current = onDirtyChange;
  });
  React.useEffect(() => {
    report.current?.(dirty, changes);
  }, [dirty, changes]);

  /* Unsaved changes: the browser asks before the tab is closed or reloaded. Moves inside the app are the app's (`onDirtyChange`). */
  React.useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (id: string, on: boolean) => setDraft((d) => ({ ...d, [id as ProjectManagerRight]: on }));

  const save = () => {
    if (!dirty || saving) return;
    const result = onSave({ ...rights, ...draft });
    if (!isThenable(result)) return;
    setPending(true);
    /* Failed: the app says so (a toast), and the edits stay to be tried again. */
    Promise.resolve(result).then(
      () => setPending(false),
      () => setPending(false),
    );
  };

  return (
    <div className={cn('flex min-w-0 flex-col font-sans', className)} {...props}>
      <PageTitle title={title} />
      <div className="px-8 pb-8">
        <section aria-labelledby={headingId} className="flex max-w-220 min-w-0 flex-col rounded-md bg-surface-elevated">
          <h2 id={headingId} className="px-6 pt-2 text-body-lg-medium text-text-primary">
            Project Manager
          </h2>
          <div className="flex flex-col gap-4 px-6 pt-6 pb-4">
            <p className="text-body-md-regular text-text-secondary">
              What a Project Manager can do on the Added Values of the projects they manage, in the domains they can open. On every other AV
              they are a User. Admins can always do all of it.
            </p>
            {/* Wide enough for its three columns on a narrow screen: the table scrolls in its own box rather than squeezing. */}
            <div className="-m-1 overflow-x-auto p-1">
              <PermissionsTable
                className="min-w-140"
                groups={groups}
                values={draft}
                onChange={set}
                disabled={saving}
                caption="What a Project Manager can do"
              />
            </div>
            <p className="text-body-sm-regular text-text-secondary">
              Saved changes apply to every Project Manager at once. Who is a Project Manager, and for which projects, is set in Accounts.
            </p>
          </div>
          <SaveBar
            className="border-t border-stroke-subtle px-6 py-4"
            changes={changes}
            loading={saving}
            onSave={save}
            onCancel={() => setDraft(rights)}
          />
        </section>
      </div>
    </div>
  );
}
PermissionsPage.displayName = 'PermissionsPage';
