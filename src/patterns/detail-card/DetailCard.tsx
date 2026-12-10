import * as React from 'react';
import { cn } from '../../lib/cn';
import { Avatar } from '../../atoms/avatar';
import { Badge } from '../../atoms/badge';
import { Button } from '../../atoms/button';
import { Icon } from '../../atoms/icon';
import { Input } from '../../atoms/input';
import { Tag } from '../../atoms/tag';
import { Chip } from '../../atoms/chip';
import { Tooltip } from '../../atoms/tooltip';
import { CycleTag } from '../../components/cycle-tag';
import { DatePicker } from '../../components/date-picker';
import { DueDateTag, dueDateTone } from '../../components/due-date-tag';
import { AssigneeSelectionDropdown } from '../../components/assignee-selection-dropdown';
import { Popover } from '../../components/popover';
import { SearchSelect, type SearchSelectOption } from '../../components/search-select';
import { AV_STATUSES, StatusTag, type AVStatus } from '../../components/status-tag';
import { AV_TYPES, AV_TYPE_DESCRIPTION, AV_TYPE_NAME, TypeGlyph, TypeTag, type AVType } from '../../components/type-tag';
import { AV_URGENCIES, UrgencyGlyph, UrgencyTag, type AVUrgency } from '../../components/urgency-tag';
import { ViewersPicker, type ViewersPickerProps } from '../../components/viewers-picker';
import { useDateFormat } from '../../lib/format-date';

/**
 * DetailCard — the facts about one Added Value, down the right of its page: who started it and
 * who is on it, the dates, the cycle, the status, how urgent it is, what kind, its project and its
 * tags. Read it, or edit it in place. Read off Figma's `Detail_Card` set and its `_Detail_Card_Item_*`
 * rows.
 *
 * **`type` picks which of the four cards it is**, and each is a fixed list of fields, as the design
 * draws them (the table is in `docs/detail-card.md`): `viewing` (everything), `initiated` (an AV
 * initiated to another domain: an "Initiated to" row, no people or dates), `editing` (the fields that can
 * be changed, so no Status) and `new` (an AV being created: Initiator, Project, Tags, Type, Urgency).
 * `domain` then trims it: **Product has no Cycle**; Development has every field.
 *
 * **Project and Tags** (AV VCP-14316, designed 8 Dec 2026): an AV has **one Project**, from the same list in
 * every domain (it replaces Global Tags). **Tags** is one dropdown in two groups, one pick each: its
 * **Category** (Bug, Improvement, New Feature: `value.category`, required to submit) and one of the
 * domain's own tags (`value.tags`, optional). A second pick in a group replaces the first, and each pick
 * closes the list (`SearchSelect`'s `onePerGroup`). There is no separate AV Category field.
 *
 * Values go in as `value` and come out through `onChange` (editing), and the options for the
 * dropdowns as `options`. **People are added, edited and removed in the card**, as the design's flow
 * draws it: the + beside Initiator or Assignee opens a small form under the chips (a user, for an
 * assignee a role and capacity points, then Cancel and Add); a chip's pencil turns that chip into
 * the same form (Cancel and Save); its ✕ removes it. The Initiator has no pencil. The page owns the
 * data and the viewers list (a placeholder pill for now).
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export type DetailCardType = 'viewing' | 'initiated' | 'editing' | 'new';
export type DetailCardDomain = 'design' | 'development';

export interface DetailCardPerson {
  name: string;
  /** Photo. Without it the avatar draws initials. */
  src?: string;
  /** Under the name on an assignee: "Assignee". */
  description?: string;
  /** Their capacity points, shown as the chip's count. */
  points?: number;
  /** Whether they are free for the dates the AV has. Give it (on `options.people`, and on the assignees) and the Development domain's assignee picker shows availability; leave it out and the picker is the plain list. */
  availability?: 'available' | 'busy' | 'unavailable';
  /** When a busy or unavailable person is free again, as the pill reads it ("May 17"). */
  until?: string;
}

export interface DetailCardInitiatedDomain {
  /** The domain it was initiated to: "Product". */
  domain: string;
  /** Its status there: "Initiated". */
  status: string;
}

/** What the card shows. Every field is optional; the card draws the ones its `type` has. ISO `yyyy-mm-dd` for dates. */
export interface DetailCardValue {
  /** Several people can start an AV. */
  initiators?: readonly DetailCardPerson[];
  assignees?: readonly DetailCardPerson[];
  startDate?: string;
  dueDate?: string;
  /** The cycle's `value` from `options.cycles`. */
  cycle?: string;
  status?: string;
  urgency?: AVUrgency;
  type?: AVType;
  /** The AV's one project, from `options.projects`: the same list in every domain. Required to submit (the page says so through `errors.project`). */
  project?: string;
  /** Its category, from `options.categories` (Bug, Improvement, New Feature). Shown and picked in the Tags field, first. Required to submit (`errors.category`). */
  category?: string;
  /** The domain's own tag, from `options.tags`: one at most, optional. Shown in the Tags field after the category. */
  tags?: readonly string[];
  capacityPoints?: number;
  initiatedTo?: readonly DetailCardInitiatedDomain[];
  deploymentDate?: string;
  dateInitiated?: string;
  dateAccepted?: string;
}

export type DetailCardField = Exclude<keyof DetailCardValue, never>;

/** The cycle options carry the dates, so the read card can draw a `CycleTag`. */
export interface DetailCardCycle {
  value: string;
  code: string;
  start: string;
  end: string;
}

export interface DetailCardOptions {
  /** Who can be added as Initiator or Assignee. */
  people?: readonly DetailCardPerson[];
  /** The roles an Assignee can be given. Default QA, Design and Assignee. */
  roles?: readonly string[];
  cycles?: readonly DetailCardCycle[];
  /** The Projects the Super Admin keeps: the same list in every domain. */
  projects?: ReadonlyArray<string | SearchSelectOption>;
  /** The Categories the Super Admin keeps: the Tags field's first group. */
  categories?: ReadonlyArray<string | SearchSelectOption>;
  /** The domain's own tags, kept by its Admins: the Tags field's second group. */
  tags?: ReadonlyArray<string | SearchSelectOption>;
}

/* THE mapping — card type → the fields it has, in order. Off Figma's four `Detail_Card` types. The category has no
   row of its own: it is the Tags field's first group (AV VCP-14316). */
const FIELDS: Record<DetailCardType, readonly DetailCardField[]> = {
  viewing: [
    'initiators', 'assignees', 'startDate', 'dueDate', 'cycle', 'status', 'urgency', 'type',
    'project', 'tags', 'capacityPoints', 'deploymentDate', 'dateInitiated',
  ],
  initiated: [
    'initiators', 'initiatedTo', 'status', 'urgency', 'type', 'project', 'tags',
    'deploymentDate', 'dateInitiated',
  ],
  editing: [
    'initiators', 'assignees', 'startDate', 'dueDate', 'cycle', 'project', 'tags',
    'type', 'urgency', 'capacityPoints',
  ],
  new: ['initiators', 'project', 'tags', 'type', 'urgency'],
};

/* The Tags dropdown's two group headings, as Figma draws them (`2357:23717`). */
const CATEGORY_GROUP = 'Category · pick one';
const DOMAIN_TAGS_GROUP = 'Domain Tags · optional';
/* A category and a domain tag can share a name, so each pick's value says which group it is from. */
const CATEGORY_KEY = 'category:';
const TAG_KEY = 'tag:';

const LABEL: Partial<Record<DetailCardField, string>> = {
  initiators: 'Initiator',
  assignees: 'Assignee',
  startDate: 'Start Date',
  dueDate: 'Due Date',
  cycle: 'Cycle',
  initiatedTo: 'Initiated to',
  status: 'Status',
  urgency: 'Urgency',
  type: 'Type',
  project: 'Project',
  tags: 'Tags',
  capacityPoints: 'Capacity Points',
};

const parts = (iso: string) => iso.split('-').map(Number) as [number, number, number];
const toDate = (iso: string) => {
  const [y, m, d] = parts(iso);
  return new Date(y, m - 1, d);
};

/** What a busy or unavailable assignee says under their field (Figma's `Assignee Busy Warning`). */
const BUSY_NOTE = 'This assignee is busy during the selected dates, but can still be assigned.';
const UNAVAILABLE_NOTE = 'This assignee is not available during the selected dates and cannot be assigned.';
/* The card only knows availability with both dates or a cycle, so its notice asks for both (the dropdown's own default asks for a start date). */
const UNKNOWN_NOTE = 'Assignee availability is unknown. Select a start and due date, or a cycle, first to view availability.';
/** Why the + beside Assignee is disabled on an AV that was initiated to another domain. */
const INITIATED_NOTE = "Assignees can't be added to an initiated Added Value. Assign them on its domain copy instead.";

export interface DetailCardProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  /** Which card. Fixes the fields; see the table in the docs. */
  type: DetailCardType;
  /** Product (`'design'`) has no Cycle; Development has every field. Default `development`. */
  domain?: DetailCardDomain;
  value: DetailCardValue;
  /** Editing and new: fires with the whole value, changed. */
  onChange?: (value: DetailCardValue) => void;
  /** The dropdowns' options. */
  options?: DetailCardOptions;
  /** Editing and new: a message under a field, which also marks it invalid. A missing category is `errors.category`: it shows under Tags. */
  errors?: Partial<Record<DetailCardField, string>>;
  /**
   * Editing and new: fields shown but locked, as Figma's multipart part edit
   * page (`1404:132644`) greys the ones a part takes from its parent. Applies to
   * the dropdowns and the dates; a locked field keeps its value and can't change.
   */
  readOnly?: readonly DetailCardField[];
  /**
   * Editing: the assignees can't be added to. The + beside Assignee is disabled and says why on hover and focus. Left out, it follows the AV: one that was initiated to another domain
   * (it has `initiatedTo`) is locked, because its assignees are set on its domain copy; its chips can still be edited and removed.
   *
   * A sentence instead of `true` locks the whole field for that reason: the + says it, and the chips have no pencil and no ✕ (a pencil can
   * change the person, so it would be another way to assign). A Project Manager without *Assign and remove people* on an AV they didn't
   * raise (`PROJECT_MANAGER_ASSIGNEES_LOCKED`, decided 9 Dec 2026, Figma Note · 12).
   */
  lockAssignees?: boolean | string;
  /**
   * The viewers pill with its list and its picker (`ViewersPicker`): hover for who is viewing, press to search and add people or remove viewers. Shown on the read cards, never
   * while editing.
   */
  viewers?: ViewersPickerProps;
  /** Just a count and a press: the pill only, for a page that has no list yet. `viewers` wins when both are given. */
  viewerCount?: number;
  onViewers?: () => void;
  /** Due dates this many days away or fewer read as due soon. Default 3. */
  dueSoonWithinDays?: number;
}

/** The capacity points an AV can be given: the Fibonacci steps the team estimates in. */
const POINTS = ['0', '1', '2', '3', '5', '8', '13'];

const toOptions = (rows: ReadonlyArray<string | SearchSelectOption> = []) => rows;
const asOption = (row: string | SearchSelectOption): SearchSelectOption =>
  typeof row === 'string' ? { value: row, label: row } : row;

/**
 * The Tags dropdown's rows: the categories under one heading, the domain's tags under the other. A value already on the
 * AV that is no longer in its list still gets a row, so it keeps its name and can be removed.
 */
function tagRows(
  categories: ReadonlyArray<string | SearchSelectOption> = [],
  tags: ReadonlyArray<string | SearchSelectOption> = [],
  value: DetailCardValue,
): SearchSelectOption[] {
  const group = (
    rows: ReadonlyArray<string | SearchSelectOption>,
    picked: readonly string[],
    key: string,
    name: string,
  ) => {
    const list = rows.map(asOption);
    const missing = picked.filter((v) => !list.some((o) => o.value === v)).map((v) => ({ value: v, label: v }));
    return [...list, ...missing].map((o) => ({ ...o, value: key + o.value, group: name }));
  };
  return [
    ...group(categories, value.category ? [value.category] : [], CATEGORY_KEY, CATEGORY_GROUP),
    ...group(tags, value.tags ?? [], TAG_KEY, DOMAIN_TAGS_GROUP),
  ];
}

/** The Tags dropdown's picks, back to the value: the category, and the one domain tag. */
function fromTagPicks(next: readonly string[]): Pick<DetailCardValue, 'category' | 'tags'> {
  const category = next.find((v) => v.startsWith(CATEGORY_KEY))?.slice(CATEGORY_KEY.length);
  const tag = next.find((v) => v.startsWith(TAG_KEY))?.slice(TAG_KEY.length);
  return { category, tags: tag === undefined ? [] : [tag] };
}

export const DetailCard = React.forwardRef<HTMLElement, DetailCardProps>(
  (
    {
      className,
      type,
      domain = 'development',
      value,
      onChange,
      options,
      errors,
      readOnly,
      lockAssignees,
      viewers,
      viewerCount,
      onViewers,
      dueSoonWithinDays = 3,
      ...props
    },
    ref,
  ) => {
    const editing = type === 'editing' || type === 'new';
    /* Every date the card reads out: dd/mm/yyyy, or the person's locale when the product sets one — the same as every date in the system. */
    const { format: showDate, range: showRange } = useDateFormat();
    const fields = FIELDS[type].filter((f) => !(domain === 'design' && f === 'cycle'));
    const set = (patch: Partial<DetailCardValue>) => onChange?.({ ...value, ...patch });
    /** Shown, but it can't be changed. */
    const locked = (field: DetailCardField) => editing && !!readOnly?.includes(field);
    /* Availability is only known once the AV has dates (or a cycle, which has them). Before that the picker says so. */
    const availabilityKnown = Boolean((value.startDate && value.dueDate) || value.cycle);
    /* A sentence locks the whole field and is what the + says; otherwise the initiated AV's lock, on the + alone. */
    const lockReason = typeof lockAssignees === 'string' && lockAssignees !== '' ? lockAssignees : undefined;
    const assigneesLocked =
      lockReason !== undefined || (typeof lockAssignees === 'boolean' ? lockAssignees : editing && (value.initiatedTo?.length ?? 0) > 0);
    const cycles = options?.cycles ?? [];
    const cycleOptions: SearchSelectOption[] = cycles.map((c) => ({
      value: c.value,
      label: `${c.code} (${showRange(c.start, c.end)})`,
      shortLabel: c.code,
    }));

    const people = (list: readonly DetailCardPerson[] | undefined, role?: string) =>
      (list ?? []).map((p) => (
        <Chip
          key={p.name}
          size="md"
          tone="brand"
          avatar={<Avatar name={p.name} src={p.src} tone="brand" size="sm" />}
          label={p.name}
          description={p.description ?? role}
          count={p.points}
        />
      ));

    const body: Partial<Record<DetailCardField, React.ReactNode>> = {};

    body.initiators = <div className="flex flex-wrap gap-2">{people(value.initiators)}</div>;
    body.assignees = <div className="flex flex-wrap gap-2">{people(value.assignees, 'Assignee')}</div>;

    body.startDate = editing ? (
      <DateField label="Start Date" value={value.startDate} onChange={(v) => set({ startDate: v })} error={errors?.startDate} disabled={locked('startDate')} />
    ) : value.startDate ? (
      <Tag size="md" tone="neutral">{showDate(value.startDate)}</Tag>
    ) : null;
    body.dueDate = editing ? (
      <DateField label="Due Date" value={value.dueDate} onChange={(v) => set({ dueDate: v })} error={errors?.dueDate} disabled={locked('dueDate')} />
    ) : value.dueDate ? (
      <DueDateTag size="md" date={value.dueDate} proximity={dueDateTone({ due: toDate(value.dueDate), soonWithinDays: dueSoonWithinDays })} />
    ) : null;

    const cycle = cycles.find((c) => c.value === value.cycle);
    body.cycle = editing ? (
      <SearchSelect
        aria-label="Cycle"
        fullWidth
        placeholder="Select cycle"
        searchPlaceholder="Search cycles"
        options={cycleOptions}
        value={value.cycle ?? ''}
        onChange={(v: string) => set({ cycle: v })}
        error={errors?.cycle}
        disabled={locked('cycle')}
      />
    ) : cycle ? (
      <CycleTag size="md" code={cycle.code} start={cycle.start} end={cycle.end} />
    ) : null;

    body.status = value.status ? (
      (AV_STATUSES as readonly string[]).includes(value.status) ? (
        <StatusTag size="md" status={value.status as AVStatus} />
      ) : (
        <StatusTag size="md" custom={value.status} />
      )
    ) : null;
    body.initiatedTo = (
      <ul className="flex w-full flex-col gap-2">
        {(value.initiatedTo ?? []).map((d) => (
          <li
            key={d.domain}
            className="flex min-h-14 items-center justify-between gap-2 rounded-md border border-stroke-default px-3 text-body-sm-regular text-text-primary"
          >
            {d.domain}
            {(AV_STATUSES as readonly string[]).includes(d.status) ? (
              <StatusTag size="md" status={d.status as AVStatus} />
            ) : (
              <StatusTag size="md" custom={d.status} />
            )}
          </li>
        ))}
      </ul>
    );

    body.urgency = editing ? (
      <SearchSelect
        aria-label="Urgency"
        fullWidth
        placeholder="Select urgency"
        searchable={false}
        options={[...AV_URGENCIES]}
        /* Each urgency with its glyph, in the row and in the field, as the tag draws it when read. */
        renderOption={(o) => (
          <>
            <UrgencyGlyph urgency={o.value as AVUrgency} />
            {o.label}
          </>
        )}
        valueGlyph={(v) => <UrgencyGlyph urgency={v as AVUrgency} />}
        value={value.urgency ?? ''}
        onChange={(v: string) => set({ urgency: v as AVUrgency })}
        error={errors?.urgency}
        disabled={locked('urgency')}
      />
    ) : value.urgency ? (
      <UrgencyTag size="md" variant="tonal" urgency={value.urgency} />
    ) : null;
    body.type = editing ? (
      <SearchSelect
        aria-label="Type"
        fullWidth
        placeholder="Select type"
        searchable={false}
        options={[...AV_TYPES]}
        /* Each type with its glyph, its full name and what it covers, as the live product's picker explains them;
           the field shows the glyph and "Type 1" alone. */
        renderOption={(o) => {
          const t = o.value as AVType;
          return (
            <span className="flex min-w-0 items-start gap-2">
              <TypeGlyph type={t} className="mt-0.5" />
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-label-sm-semibold text-text-primary">{`${t} - ${AV_TYPE_NAME[t]}`}</span>
                <span className="text-caption-md-regular text-text-secondary">{AV_TYPE_DESCRIPTION[t]}</span>
              </span>
            </span>
          );
        }}
        valueGlyph={(v) => <TypeGlyph type={v as AVType} />}
        value={value.type ?? ''}
        onChange={(v: string) => set({ type: v as AVType })}
        error={errors?.type}
        disabled={locked('type')}
      />
    ) : value.type ? (
      <TypeTag size="md" variant="faint" info tooltip="full" type={value.type} />
    ) : null;

    /* One pick, shown as its name in the field, as Type is. Read, it is a brand tag. */
    body.project = editing ? (
      <SearchSelect
        aria-label="Project"
        fullWidth
        placeholder="Select project"
        searchPlaceholder="Search projects"
        options={toOptions(options?.projects)}
        value={value.project ?? ''}
        onChange={(v: string) => set({ project: v })}
        error={errors?.project}
        disabled={locked('project')}
      />
    ) : value.project ? (
      <Tag size="md" tone="brand">{value.project}</Tag>
    ) : null;

    /* The category first, then the domain's tag: in the field as removable tags, and read as grey tags. One pick per group
       (`onePerGroup`): the picked row is highlighted, a second pick replaces it, and each pick closes the list (8 Dec 2026). */
    const tagPicks = [
      ...(value.category ? [CATEGORY_KEY + value.category] : []),
      ...(value.tags ?? []).map((t) => TAG_KEY + t),
    ];
    const tagNames = [...(value.category ? [value.category] : []), ...(value.tags ?? [])];
    body.tags = editing ? (
      <SearchSelect
        multiple
        onePerGroup
        display="tags"
        aria-label="Tags"
        fullWidth
        placeholder="Select tags"
        searchPlaceholder="Search tags"
        options={tagRows(options?.categories, options?.tags, value)}
        value={tagPicks}
        onChange={(v: string[]) => set(fromTagPicks(v))}
        error={errors?.category ?? errors?.tags}
        disabled={locked('tags') || locked('category')}
      />
    ) : tagNames.length > 0 ? (
      <div className="flex flex-wrap gap-2">
        {tagNames.map((t, i) => (
          <Tag key={`${i}-${t}`} size="md" tone="neutral">
            {t}
          </Tag>
        ))}
      </div>
    ) : null;
    body.capacityPoints = editing ? (
      <SearchSelect
        aria-label="Capacity Points"
        fullWidth
        placeholder="Select points"
        searchable={false}
        options={POINTS}
        value={value.capacityPoints === undefined ? '' : String(value.capacityPoints)}
        onChange={(v: string) => set({ capacityPoints: Number(v) })}
        error={errors?.capacityPoints}
        disabled={locked('capacityPoints')}
      />
    ) : value.capacityPoints !== undefined ? (
      <Badge size="lg" tone="neutral">{String(value.capacityPoints)}</Badge>
    ) : null;

    const hasViewers = (viewers !== undefined || viewerCount !== undefined) && !editing;
    const viewersNode = viewers ? <ViewersPicker {...viewers} /> : <Viewers count={viewerCount ?? 0} onPress={onViewers} />;

    return (
      <section
        ref={ref}
        aria-label="Details"
        className={cn('flex flex-col gap-6 rounded-md bg-surface-elevated p-6 font-sans', className)}
        {...props}
      >
        {fields.map((field) => {
          if (field === 'deploymentDate') {
            return value.deploymentDate ? (
              <Muted key={field} label="Deployment Date" date={showDate(value.deploymentDate)} />
            ) : null;
          }
          if (field === 'dateInitiated') {
            if (!value.dateInitiated && !value.dateAccepted) return null;
            return (
              <div key={field} className="flex gap-4">
                {value.dateInitiated && <Muted label="Date Initiated" date={showDate(value.dateInitiated)} />}
                {value.dateAccepted && (
                  <>
                    <span aria-hidden="true" className="w-px self-stretch bg-stroke-subtle" />
                    <Muted label="Date Accepted" date={showDate(value.dateAccepted)} />
                  </>
                )}
              </div>
            );
          }
          if (editing && (field === 'initiators' || field === 'assignees')) {
            const isInitiator = field === 'initiators';
            return (
              <PeopleField
                key={field}
                kind={isInitiator ? 'initiator' : 'assignee'}
                label={LABEL[field] ?? field}
                people={(isInitiator ? value.initiators : value.assignees) ?? []}
                directory={options?.people ?? []}
                roles={options?.roles ?? ['QA', 'Design', 'Assignee']}
                withAvailability={!isInitiator && domain === 'development'}
                availabilityKnown={availabilityKnown}
                lockedReason={!isInitiator && assigneesLocked ? (lockReason ?? INITIATED_NOTE) : undefined}
                chipsLocked={!isInitiator && lockReason !== undefined}
                error={isInitiator ? errors?.initiators : errors?.assignees}
                onChange={(list) => (isInitiator ? set({ initiators: list }) : set({ assignees: list }))}
                aside={isInitiator && hasViewers ? viewersNode : undefined}
              />
            );
          }
          const node = body[field];
          if (node === null || node === undefined) return null;
          return (
            <Item
              key={field}
              label={LABEL[field] ?? field}
              aside={field === 'initiators' && hasViewers ? viewersNode : undefined}
            >
              {node}
            </Item>
          );
        })}
      </section>
    );
  },
);
DetailCard.displayName = 'DetailCard';

/** One field: its label, an optional + beside it, an optional control at the far right, and the value under. */
function Item({
  label,
  onAdd,
  addDisabled,
  addLockedReason,
  addRef,
  aside,
  describedBy,
  children,
}: {
  label: string;
  onAdd?: () => void;
  /** The + can't be used on this card, and this is why: it is dimmed, still reachable by keyboard, and says so on hover and focus. */
  addLockedReason?: string;
  /** The + button, for a field that puts focus back on it. */
  addRef?: React.Ref<HTMLButtonElement>;
  /** The + is dimmed and does nothing while a form is open. */
  addDisabled?: boolean;
  aside?: React.ReactNode;
  /** The id of the error under the field, so the group is described by it. */
  describedBy?: string;
  children: React.ReactNode;
}) {
  const id = React.useId();
  return (
    <div role="group" aria-labelledby={id} aria-describedby={describedBy} className="flex flex-col items-start gap-2">
      <div className="flex w-full items-center gap-2">
        <span id={id} className="text-title-sm-semibold text-text-primary">
          {label}
        </span>
        {onAdd && (() => {
          const plus = (
            <button
              ref={addRef}
              type="button"
              aria-label={`Add ${label.toLowerCase()}`}
              /* Locked: aria-disabled, not disabled, so it stays in the tab order and the tooltip can be read; it does nothing. */
              aria-disabled={addLockedReason ? true : undefined}
              onClick={addLockedReason ? undefined : onAdd}
              disabled={addDisabled}
              className={cn(
                'disabled:pointer-events-none disabled:bg-action-primary-surface-disabled aria-disabled:bg-action-primary-surface-disabled aria-disabled:cursor-not-allowed',
                'relative grid size-5 place-items-center rounded-full bg-action-primary-surface-default text-action-primary-content-default',
                'hover:bg-action-primary-surface-hover active:bg-action-primary-surface-pressed aria-disabled:hover:bg-action-primary-surface-disabled before:absolute before:-inset-2.5',
                'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
              )}
            >
              <Icon name="plus" size="sm" aria-hidden="true" />
            </button>
          );
          return addLockedReason ? <Tooltip content={addLockedReason}>{plus}</Tooltip> : plus;
        })()}
        {aside && <span className="ml-auto">{aside}</span>}
      </div>
      {children}
    </div>
  );
}

function Muted({ label, date }: { label: string; date: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-title-sm-semibold text-text-tertiary">{label}</span>
      <span className="text-body-sm-regular text-text-tertiary">{date}</span>
    </div>
  );
}

/** The bare viewers pill: an eye and a count, for a page with no list yet (`viewerCount`); it only reports a press. With `viewers`, `ViewersPicker` is drawn instead. */
function Viewers({ count, onPress }: { count: number; onPress?: () => void }) {
  return (
    <button
      type="button"
      aria-label={`${count} viewers`}
      onClick={onPress}
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-sm border border-neutral-outline-border-default px-2',
        'text-caption-md-medium text-neutral-outline-content-default',
        'hover:bg-neutral-outline-surface-hover active:bg-neutral-outline-surface-pressed',
        'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
      )}
    >
      <Icon name="eye" size="sm" aria-hidden="true" />
      {count}
    </button>
  );
}

/** A date in the editing card: a field that shows it and a calendar that picks it. */
function DateField({
  label,
  value,
  onChange,
  error,
  disabled,
}: {
  label: string;
  value?: string;
  onChange: (iso: string) => void;
  error?: string;
  /** Locked (DetailCard's `readOnly`): shown, never opens. */
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const errorId = React.useId();
  /* dd/mm/yyyy, or the person's locale when the product sets one — the same as every date in the system. */
  const dates = useDateFormat();
  return (
    <div className="w-full">
      <Popover
        open={open && !disabled}
        onOpenChange={(next) => setOpen(next && !disabled)}
        align="left"
        className="w-full"
        /* As InlineDateEdit sets it: the panel is the picker, no wider and with no padding of its own. */
        width="auto"
        panelClassName="p-0"
        trigger={
          <Input
            readOnly
            /* It opens a calendar, so it is a combobox: that role allows the expanded state the popover sets. */
            role="combobox"
            fullWidth
            aria-label={label}
            invalid={!!error}
            aria-describedby={error ? errorId : undefined}
            leadingIcon={<Icon name="calendar-blank" size="sm" />}
            placeholder={dates.placeholder}
            value={value ? dates.format(value) : ''}
            disabled={disabled}
            onClick={() => !disabled && setOpen(true)}
          />
        }
        content={
          <DatePicker
            mode="day"
            value={value}
            onChange={(iso) => {
              onChange(iso);
              setOpen(false);
            }}
          />
        }
      />
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-caption-md-medium text-accent-critical-outline-content-default">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Initiator or Assignee while editing: the chips, each with a pencil (an assignee) and a ✕ on hover or
 * focus, and the + that opens the form for a new person under them. A chip being edited turns into the
 * form in its place. While a form is open the + is dimmed. There can be several initiators. An initiator has no pencil: it is removed
 * and added again.
 */
function PeopleField({
  kind,
  label,
  people,
  directory,
  roles,
  withAvailability,
  availabilityKnown,
  lockedReason,
  chipsLocked,
  error,
  onChange,
  aside,
}: {
  kind: 'initiator' | 'assignee';
  label: string;
  people: readonly DetailCardPerson[];
  directory: readonly DetailCardPerson[];
  roles: readonly string[];
  /** The Development domain's assignee form: the availability picker, when the people carry availability. */
  withAvailability?: boolean;
  availabilityKnown?: boolean;
  /** The + is disabled, and this is why. */
  lockedReason?: string;
  /** The chips can't be changed either: no pencil and no ✕, only who is on it. */
  chipsLocked?: boolean;
  /** What is wrong with the list (an Initiator is required): under the chips, in the critical colour. Like every other field's error it is the group's description, not an alert: the page's toast already announces it once. */
  error?: string;
  onChange: (people: DetailCardPerson[]) => void;
  aside?: React.ReactNode;
}) {
  const errorId = React.useId();
  const [mode, setMode] = React.useState<{ type: 'add' } | { type: 'edit'; index: number } | null>(null);
  /* Focus never falls to the page when the control that had it goes: opening the form disables the + (and replaces a chip), closing it removes the form, and removing a chip removes its buttons. Each step
     says where focus belongs next; the effect below puts it there once that control is on screen. */
  const addButton = React.useRef<HTMLButtonElement>(null);
  const row = React.useRef<HTMLDivElement>(null);
  /* A chip widens by about 50 when its edit and remove buttons show on hover. Left to wrap freely, a chip that
     only just fits at a line's end would wrap away from the pointer, narrow, jump back and widen again, over and
     over. So the line breaks are worked out at rest, as if the widest-growing chip on each line were already
     showing its buttons, then held with a full-width break. Hovering then only ever widens a chip into room its
     line already has, so nothing changes line (decided 26 Nov 2026, see `docs/detail-card.md`). Re-measured
     when the field resizes or the list changes, never while a chip is hovered or focused (it would be measured
     wide). */
  const [breaks, setBreaks] = React.useState<ReadonlySet<number>>(() => new Set());
  React.useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => {
      if (el.querySelector('.group:hover, .group:focus-within')) return;
      const width = el.clientWidth;
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const next = new Set<number>();
      let used = -1;
      let grow = 0;
      for (const item of el.querySelectorAll<HTMLElement>(':scope > [data-chip-index]')) {
        const w = item.offsetWidth;
        /* How far this chip widens: its clipped buttons' full width. */
        const g = item.querySelector<HTMLElement>('[data-chip-actions]')?.scrollWidth ?? 0;
        if (used >= 0 && used + gap + w + Math.max(grow, g) > width) {
          next.add(Number(item.dataset.chipIndex));
          used = w;
          grow = g;
        } else {
          used = used < 0 ? w : used + gap + w;
          grow = Math.max(grow, g);
        }
      }
      setBreaks((prev) => (prev.size === next.size && [...next].every((n) => prev.has(n)) ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [people, mode]);
  const focusNext = React.useRef<{ to: 'add' } | { to: 'chip'; index: number } | null>(null);
  const done = () => setMode(null);
  /* The first action on a chip: Edit (an assignee) or Remove (an initiator has no pencil). */
  const chipAction = (person: DetailCardPerson | undefined) =>
    person
      ? (row.current?.querySelector<HTMLElement>(`button[aria-label="Edit ${person.name}"], button[aria-label="Remove ${person.name}"]`) ?? null)
      : null;
  React.useEffect(() => {
    const target = focusNext.current;
    if (!target || mode !== null) return;
    const el = target.to === 'add' ? addButton.current : chipAction(people[target.index]);
    /* Nothing to land on in the row (the last chip went): the + is what is left. */
    const landing = el ?? addButton.current;
    if (!landing || landing.hasAttribute('disabled')) return;
    focusNext.current = null;
    landing.focus();
  }, [mode, people]); // eslint-disable-line react-hooks/exhaustive-deps

  const form = (initial: DetailCardPerson | undefined, submitLabel: string, commit: (p: DetailCardPerson) => void) => (
    <PersonForm
      kind={kind}
      initial={initial}
      directory={directory}
      roles={roles}
      withAvailability={withAvailability}
      availabilityKnown={availabilityKnown}
      submitLabel={submitLabel}
      onCancel={() => {
        focusNext.current = mode?.type === 'edit' ? { to: 'chip', index: mode.index } : { to: 'add' };
        done();
      }}
      onSubmit={(person) => {
        commit(person);
        focusNext.current = mode?.type === 'edit' ? { to: 'chip', index: mode.index } : { to: 'add' };
        done();
      }}
    />
  );

  return (
    <Item
      label={label}
      onAdd={() => setMode({ type: 'add' })}
      addDisabled={mode !== null}
      addLockedReason={lockedReason}
      addRef={addButton}
      aside={aside}
      describedBy={error ? errorId : undefined}
    >
      {/* One wrapping row. A chip being edited is replaced, in its own place among the others, by the form,
          which takes a whole row (`w-full`) so the chips before it stay above and the ones after it below. */}
      {/* A held break is a 0-high line of its own, and a row gap would put 8 above it and 8 below. So the 8
          between lines is each item's 4 above and below instead (`py-1`, on them below). */}
      <div ref={row} className="-my-1 flex w-full flex-wrap gap-x-2">
        {people.map((p, index) =>
          mode?.type === 'edit' && mode.index === index ? (
            <React.Fragment key={p.name}>
              {form(p, 'Save', (person) =>
                onChange(people.map((existing, i) => (i === index ? person : existing))),
              )}
            </React.Fragment>
          ) : (
            <React.Fragment key={p.name}>
            {breaks.has(index) && <div aria-hidden className="basis-full" />}
            <div data-chip-index={index} className="flex max-w-full flex-col items-start gap-1 py-1">
              <Chip
              size="md"
              tone="brand"
              variant="outline"
              /* The chip's edge takes the note's colour, so the note reads as belonging to it. */
              className={
                kind !== 'assignee'
                  ? undefined
                  : p.availability === 'busy'
                    ? 'border-accent-warning-outline-border-default'
                    : p.availability === 'unavailable'
                      ? 'border-accent-critical-outline-border-default'
                      : undefined
              }
              actions="hover"
              avatar={<Avatar name={p.name} src={p.src} tone="brand" size="sm" />}
              label={p.name}
              description={kind === 'assignee' ? (p.description ?? 'Assignee') : undefined}
              count={p.points}
              /* Named for the person, so a row of chips is not a row of identical "Edit" and "Remove". */
              editLabel={`Edit ${p.name}`}
              removeLabel={`Remove ${p.name}`}
              onEdit={kind === 'assignee' && !chipsLocked ? () => setMode({ type: 'edit', index }) : undefined}
              onRemove={
                chipsLocked
                  ? undefined
                  : () => {
                      /* The next chip's action (the one now at this place), or the + when it was the last. */
                      focusNext.current = { to: 'chip', index };
                      onChange(people.filter((_, i) => i !== index));
                    }
              }
            />
              {kind === 'assignee' && p.availability === 'busy' && (
                <p className="text-caption-md-medium text-accent-warning-outline-content-default">{`${p.name} is busy during the selected dates, but can still be assigned.`}</p>
              )}
              {kind === 'assignee' && p.availability === 'unavailable' && (
                <p className="text-caption-md-medium text-accent-critical-outline-content-default">{`${p.name} is not available during the selected dates and cannot be assigned.`}</p>
              )}
            </div>
            </React.Fragment>
          ),
        )}
        {mode?.type === 'add' &&
          form(undefined, 'Add', (person) => onChange([...people, person]))}
      </div>
      {error && (
        <p id={errorId} className="text-caption-md-medium text-accent-critical-outline-content-default">
          {error}
        </p>
      )}
    </Item>
  );
}

/** The form under the chips: a user, for an assignee a role and capacity points, then Cancel and Add / Save. */
function PersonForm({
  kind,
  initial,
  directory,
  roles,
  withAvailability,
  availabilityKnown,
  submitLabel,
  onCancel,
  onSubmit,
}: {
  kind: 'initiator' | 'assignee';
  initial?: DetailCardPerson;
  directory: readonly DetailCardPerson[];
  roles: readonly string[];
  withAvailability?: boolean;
  availabilityKnown?: boolean;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (person: DetailCardPerson) => void;
}) {
  const [name, setName] = React.useState(initial?.name ?? '');
  const [role, setRole] = React.useState(initial?.description ?? (roles.includes('Assignee') ? 'Assignee' : roles[0]) ?? 'Assignee');
  const [points, setPoints] = React.useState(initial?.points !== undefined ? String(initial.points) : '');
  const known = directory.find((p) => p.name === name);
  /* The availability picker, when the people say whether they are free. Busy can still be assigned (a warning); unavailable cannot (an error, and Add is off). */
  const withPicker = Boolean(withAvailability && kind === 'assignee' && directory.some((p) => p.availability));
  const unavailable = withPicker && known?.availability === 'unavailable';
  /* Opening the form disables the + that had focus, so focus goes into the form: the "Select user" field. */
  const formRef = React.useRef<HTMLFormElement>(null);
  React.useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('button[aria-haspopup="listbox"]')?.focus();
  }, []);

  return (
    <form
      ref={formRef}
      /* The 4 above and below that stand in for the row gap (see the chip row). */
      className="flex w-full flex-col gap-2 py-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name) return;
        onSubmit({
          ...(known ?? { name }),
          name,
          description: kind === 'assignee' ? role : undefined,
          points: kind === 'assignee' && points !== '' ? Number(points) : undefined,
        });
      }}
    >
      {withPicker ? (
        <AssigneeSelectionDropdown
          aria-label="User"
          fullWidth
          placeholder="Select user"
          availabilityKnown={availabilityKnown}
          unknownText={UNKNOWN_NOTE}
          people={directory.map((p) => ({ value: p.name, label: p.name, src: p.src, availability: p.availability ?? 'available', until: p.until }))}
          value={name}
          onChange={(v: string) => setName(v)}
          warning={known?.availability === 'busy' ? BUSY_NOTE : undefined}
          error={unavailable ? UNAVAILABLE_NOTE : undefined}
        />
      ) : (
        <SearchSelect
          aria-label={kind === 'initiator' ? 'Initiator' : 'User'}
          fullWidth
          placeholder="Select user"
          searchPlaceholder="Search by name"
          options={directory.map((p) => ({ value: p.name, label: p.name }))}
          value={name}
          onChange={(v: string) => setName(v)}
        />
      )}
      {kind === 'assignee' && (
        <div className="flex gap-2">
          <SearchSelect
            aria-label="Role"
            searchable={false}
            options={[...roles]}
            value={role}
            onChange={(v: string) => setRole(v)}
          />
          <div className="min-w-0 flex-1">
            <SearchSelect
              aria-label="Capacity points"
              fullWidth
              placeholder="Points"
              searchable={false}
              options={POINTS}
              value={points}
              onChange={(v: string) => setPoints(v)}
            />
          </div>
        </div>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!name || unavailable}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
