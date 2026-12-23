import * as React from 'react';
import { cn } from '../../lib/cn';
import {
  DataTable,
  ColumnHint,
  type DataTableColumn,
  type DataTableSort,
} from '../../components/data-table';
import { StatusTag, STATUS_COLUMN_HINT, type StatusTagProps } from '../../components/status-tag';
import { DueDateTag, type DueDateProximity } from '../../components/due-date-tag';
import { AvatarGroup, type AvatarGroupEntry } from '../../components/avatar-group';
import { Pagination } from '../../atoms/pagination';
import { UrgencyTag, URGENCY_COLUMN_HINT, type AVUrgency } from '../../components/urgency-tag';
import { TruncatedText, useIsTruncated } from '../../components/truncated-text';
import { CopyText } from '../../atoms/copy-text';
import { TypeTag, TYPE_COLUMN_HINT, type AVType } from '../../components/type-tag';
import { Tag } from '../../atoms/tag';
import { Tooltip } from '../../atoms/tooltip';
import { Button } from '../../atoms/button';
import { Divider } from '../../atoms/divider';
import { Icon } from '../../atoms/icon';
import { Skeleton } from '../../atoms/skeleton';
import { MultipartParentChip } from '../../components/multipart-parent-chip';
import { MultipartTableTag } from '../../components/multipart-table-tag';
import { TableCard } from '../../components/table-card';

/**
 * AVTable — the Added Value table: the list every VCP workspace is built
 * around. `DataTable` specialised, exactly as `docs/data-table.md` says the
 * VCP tables should be — the generic table keeps the `<table>` semantics, the
 * sorting contract and the selection contract, and this adds the nine columns
 * and nothing else.
 *
 * Read off the Figma `AV_Table` (`6785:35414`) and the `_AV_Table_Header_Item`
 * (nine types) and `_AV_Table_Row` (four variants) sets on the Added Value
 * Table page, audit batch 5, 11 September 2026.
 *
 * **It owns no mapping.** Every cell that has a vocabulary defers to the piece
 * that owns it: `StatusTag` for status, `UrgencyTag` for urgency, `TypeTag`
 * for type, `DueDateTag` for how near a date is. This file decides *which
 * columns exist and in what order*, and that is all — which is the difference
 * between a pattern and a second copy of the system.
 *
 * **Three columns are optional, and they are the design's own four row
 * variants.** Default draws seven columns; `selectable` adds the leading
 * checkbox; `actions` adds the trailing menu column. Figma draws Default,
 * Checkbox, Checkbox Selected and Action Column; those are the same two
 * booleans, so they are booleans here rather than a `variant` prop.
 *
 * **It does not sort, filter or paginate.** `rows` renders in the order given
 * and `page` is whatever the caller says — same contract as `DataTable`,
 * because the order of a thousand Added Values is the server's business.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
/**
 * A multipart Added Value is split into parts. In the table, **a child** says which part it is and links to its parent, and **a parent** says how
 * many of its parts are done. Figma's `_AV_Table_Item_AV_Title_Multipart` (`Multipart Parent=No` / `=Yes`).
 */
export type AVMultipart =
  | {
      kind: 'child';
      /** Which part: 1 of `total`. */
      position: number;
      total: number;
      /** The parent's reference, "VCP-4321". */
      parentRef: string;
      /** Where the parent is. Given, the **Parent** chip is a link that opens it in a new tab; without it (and without `onOpenParent`) the chip is plain text, since there is nowhere to go. */
      parentHref?: string;
    }
  | { kind: 'parent'; /** How many parts are completed. */ completed: number; total: number };

/**
 * The flow an AV is on, for its row's tag. Every AV of the flow carries the same tag, as every one shows the same Flow
 * card: `step` (1-based) is the step the flow is at, not this AV's own (decided 3 Dec 2026); with `stopped`, where it
 * stopped; with `completed`, the last; with `waiting`, the step at an inactive domain where it waits (7 Dec 2026).
 */
export interface AVTableHandoffFlow {
  /** Not shown, to keep the row on one line (decided 3 Dec 2026): a screen reader hears it before the step. */
  name: string;
  step: number;
  of: number;
  /**
   * The word after the step when the flow isn't simply under way: `paused` (its AV is in the Backlog), `stopped`,
   * `completed`, or `waiting` (it is at a domain that is inactive, and waits there until it is active again).
   */
  state?: 'paused' | 'stopped' | 'completed' | 'waiting';
}

/** The word each flow state adds to the tag. */
const FLOW_STATE_WORD: Record<NonNullable<AVTableHandoffFlow['state']>, string> = {
  paused: 'Paused',
  stopped: 'Stopped',
  completed: 'Completed',
  waiting: 'Waiting',
};

export interface AVTableRow {
  /** The row's identity — used for selection. Give it the AV's real id. */
  id: string;
  /** The human reference, "VCP-12345". Click to copy it (a "Copied" bubble says so); opening the AV is the title's job. */
  ref: string;
  title: string;
  /**
   * Makes it a multipart row: a **24 tag as the first item of the metadata line** (the child's "1/3" or the parent's progress ring), a **Parent: VCP-4321**
   * chip on a child, and a coloured edge at the far left of a parent's row. See `AVMultipart`. Deliberately not Figma's two-column cell: see `docs/av-table.md`.
   */
  multipart?: AVMultipart;
  /** The domain badge beside the title — "VCP", "Product". */
  domain?: string;
  /** The AV has passed Product: a green seal after the reference, "Passed Product Domain" in its tooltip (it was the BESA Passed seal until 10 Dec 2026). */
  productPassed?: boolean;
  /** @deprecated Use `productPassed`. BESA is now Product (VCP-design-system#567, 10 Dec 2026). Still draws the seal. */
  besaPassed?: boolean;
  /** The AV was rejected: a red warning glyph at the end of the details, `reason` in its tooltip. */
  rejected?: { reason: string };
  /** The AV was sent back to the backlog: a grey info glyph at the end of the details, `reason` in its tooltip. */
  backlogged?: { reason: string };
  /**
   * The AV is on a flow: a tag on the details line, after the domain, with the step the flow is at ("2/2"), and a word
   * when it isn't simply under way ("2/2 · Paused", "2/3 · Waiting"). The same on every AV of the flow; the flow's name
   * is heard, not shown.
   */
  flow?: AVTableHandoffFlow;
  /** Counts under the title. Omit or pass 0 and the glyph disappears. */
  attachments?: number;
  comments?: number;
  /**
   * The due date and how near it is. `date` is ISO `yyyy-mm-dd`: `DueDateTag` shows it dd/mm/yyyy (or the person's locale). `label` is text in its
   * place for what is not a date; do not pass a date you formatted yourself.
   */
  due?: { date?: string; label?: string; proximity?: DueDateProximity };
  urgency?: AVUrgency;
  type?: AVType;
  /** `{ status }` for a spine status, `{ custom }` for a domain step. */
  status?: StatusTagProps;
  members?: readonly AvatarGroupEntry[];
  /** "7 days ago". Already formatted — this table does not do relative time. */
  lastUpdated?: string;
  /**
   * `true`: the person can only view this AV, so with `selectable` its checkbox is disabled, with "You can only view this Added Value." in a
   * tooltip (keyboard included). Select-all skips it. Deleted Values, for a Project Manager's AVs from projects they don't manage (AV VCP-14510).
   */
  viewOnly?: boolean;
}

/** The tooltip on a `viewOnly` row's checkbox. */
export const AV_VIEW_ONLY_REASON = 'You can only view this Added Value.';

/**
 * The four columns the design puts an info glyph on. All four default to the product's copy: Urgency, Type
 * and Status from the piece that owns each (`URGENCY_COLUMN_HINT`, `TYPE_COLUMN_HINT`, `STATUS_COLUMN_HINT`),
 * Members from `MEMBERS_COLUMN_HINT`. Pass a string (or node) to change a column's copy, or `''` to drop its glyph.
 */
export interface AVTableHints {
  urgency?: React.ReactNode;
  type?: React.ReactNode;
  status?: React.ReactNode;
  members?: React.ReactNode;
}

/**
 * The Members column's tooltip: Figma's sentence (the Assigned page's Members header) with "Added Value" for Figma's "task", as the product names it
 * (decided 17 November 2026). Urgency, Type and Status keep theirs with the piece that owns the vocabulary; Members has no piece (`AvatarGroup` knows
 * nothing about this column), so the sentence lives here.
 */
export const MEMBERS_COLUMN_HINT = 'Displays the people assigned to or responsible for the Added Value';

const DEFAULT_HINTS: AVTableHints = {
  urgency: URGENCY_COLUMN_HINT,
  type: TYPE_COLUMN_HINT,
  status: STATUS_COLUMN_HINT,
  members: MEMBERS_COLUMN_HINT,
};

export interface AVTableProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  rows: readonly AVTableRow[];
  /** Sortable keys: `title`, `due`, `lastUpdated` — the three Figma marks. */
  sort?: DataTableSort;
  onSortChange?: (sort: DataTableSort) => void;
  /** Adds the leading checkbox column. Figma's Checkbox row variants. */
  selectable?: boolean;
  selected?: readonly string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Opens an AV. Given, the title becomes a button; omitted, it is text. The reference is always click-to-copy. */
  onOpen?: (row: AVTableRow) => void;
  /**
   * The reviewer pressed a row's filled **Review** tag: open the handoff review (`ReviewAVModal`, or
   * `AlreadyReviewedModal` when someone has decided first). Given, a row whose `status` is
   * `{ status: 'Review', actionable: true }` has a button for a tag; every other tag stays a label. Who sees
   * the filled tag is the page's call: the AV's initiator, or an admin of its domain. Once the decision
   * lands and the row is no longer actionable, focus goes back to the row (its title).
   */
  onReview?: (row: AVTableRow) => void;
  /** A child's **Parent: …** chip was pressed. Given, the chip is a button; the page opens the parent. */
  onOpenParent?: (row: AVTableRow) => void;
  /** Adds the trailing Actions column. Figma's Action Column row variant. */
  actions?: (row: AVTableRow) => React.ReactNode;
  /**
   * The page's filters (a `FilterBar`, a search box…). Given, the table is drawn **in a card with its filters above it** (`TableCard`), with the pagination at its foot, and `DataTable` drops its own border. Left out,
   * the table is as it always was and the page places its filters wherever it likes.
   */
  filters?: React.ReactNode;
  /** Shown above the pagination when something is selected. */
  onDeleteSelected?: (ids: readonly string[]) => void;
  deleteSelectedLabel?: (count: number) => string;
  /** Pagination renders only when all three are given. 1-based. */
  page?: number;
  pageCount?: number;
  onPageChange?: (page: number) => void;
  /**
   * Passed to `Pagination`: with `itemCount` and `pageSize` it shows the "1-50 of 1,250" range, and with
   * `onPageSizeChange` the Items select (Figma's Manage table, `940:167946`). The rows stay the caller's to slice.
   */
  itemCount?: number;
  pageSize?: number;
  pageSizeOptions?: number[];
  onPageSizeChange?: (pageSize: number) => void;
  /** The info tooltips. Urgency, Type and Status default to the product's copy — see `AVTableHints`. */
  hints?: AVTableHints;
  empty?: React.ReactNode;
  caption?: string;
  /** `false` leaves out the Due Date column: Deleted Values, where nothing is due. Default `true`. */
  dueDate?: boolean;
  /** What select-all selects, as its name and its tooltip: "Select all on this page". See `DataTable`. */
  selectAllLabel?: string;
  /** The first load: the headers stay, the rows are placeholders, and there is no pagination. "Loading …" is the page's to announce. */
  loading?: boolean;
  /**
   * Stands in for the whole table, its headers and its pagination: the list couldn't load, or has nothing in it. The filters stay. An `EmptyState` or a `TableEmpty`.
   * (`empty` keeps the headers and says it under them.)
   */
  message?: React.ReactNode;
}

/**
 * A glyph that says a thing about the AV, with the words in its tooltip. A button, because the tooltip needs a focusable trigger (`Tooltip`): focus
 * it and the sentence is read. `text` is both the tooltip and the control's name, so it says what the glyph is first: "Passed Product Domain", "Rejected: the reason".
 */
function Flag({ text, tone, icon }: { text: string; tone: 'success' | 'critical' | 'neutral'; icon: 'seal-check' | 'warning' | 'info' }) {
  return (
    /* The tooltip says what the glyph is ("Passed Product Domain", "Rejected: the reason") and is also the control's name: say it once. */
    <Tooltip content={text} placement="top" describe={false}>
      <button
        type="button"
        aria-label={text}
        className={cn(
          'grid shrink-0 place-items-center rounded-sm',
          /* The seal's green is Figma's, the green of the toast and banner glyphs. It is 2.2:1 on white, under the 3:1 a glyph that stands alone
             should clear: kept as a known exception (decided 17 November 2026). Backlogged is the quiet grey of the header hints and of the
             Backlog status tag, not Figma's green, so green in a row means Passed Product Domain and nothing else (decided the same day). */
          tone === 'success' && 'text-accent-success-outline-border-default',
          tone === 'critical' && 'text-accent-critical-outline-content-default',
          tone === 'neutral' && 'text-text-tertiary hover:text-text-secondary',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
        )}
      >
        <Icon name={icon} size={16} aria-hidden="true" />
      </button>
    </Tooltip>
  );
}

/** A count under the title: glyph, number, and the word only for screen readers. */
function Count({ icon, value, noun }: { icon: 'paperclip' | 'chat-centered-text'; value: number; noun: string }) {
  if (!value) return null;
  return (
    <span className="flex items-center gap-0.5 text-caption-md-medium text-text-tertiary">
      <Icon name={icon} size="sm" className="shrink-0" />
      {value}
      <span className="sr-only">{value === 1 ? noun : `${noun}s`}</span>
    </span>
  );
}

/** The title as the button that opens the AV: one line, ellipsed, with the whole title in a tooltip only while it is cut. */
function TitleButton({ row, onOpen }: { row: AVTableRow; onOpen: (row: AVTableRow) => void }) {
  const ref = React.useRef<HTMLButtonElement>(null);
  const truncated = useIsTruncated(ref, [row.title]);
  return (
    /* `min-w-40` (160): the title is the way into the AV, so it keeps room to be pressed however narrow the cell gets; below it the table scrolls sideways instead of squeezing the title to a sliver. */
    <Tooltip content={row.title} describe={false} disabled={!truncated} className="min-w-40 max-w-full">
      <button
        ref={ref}
        type="button"
        data-av-focus={row.id}
        onClick={() => onOpen(row)}
        className="block max-w-full truncate rounded-sm text-left text-label-sm-medium text-text-primary hover:text-text-brand-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused"
      >
        {row.title}
      </button>
    </Tooltip>
  );
}

/* The first load: the same columns, a placeholder in each cell, at a row's own height. */
const LOADING_CELL: Record<string, React.ReactNode> = {
  title: (
    <div className="flex h-20 items-center">
      <Skeleton width="80%" textStyle="body-md" />
    </div>
  ),
  due: <Skeleton width={80} textStyle="body-md" />,
  urgency: <Skeleton width={72} textStyle="body-md" />,
  type: <Skeleton width={72} textStyle="body-md" />,
  status: <Skeleton width={72} textStyle="body-md" />,
  members: <Skeleton circle width={32} />,
  lastUpdated: <Skeleton width={88} textStyle="body-md" />,
  actions: <Skeleton width={20} textStyle="body-md" />,
};
const PLACEHOLDERS: AVTableRow[] = Array.from({ length: 4 }, (_, i) => ({ id: `loading-${i}`, ref: '', title: '' }));

export function AVTable({
  className,
  rows,
  sort,
  onSortChange,
  selectable,
  selected = [],
  onSelectedChange,
  onOpen,
  onReview,
  onOpenParent,
  actions,
  onDeleteSelected,
  deleteSelectedLabel = (count) => `Delete Selected (${count})`,
  page,
  pageCount,
  onPageChange,
  itemCount,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  hints: hintOverrides,
  empty,
  caption = 'Added Values',
  filters,
  dueDate = true,
  selectAllLabel,
  loading,
  message,
  ...props
}: AVTableProps) {
  const hints = { ...DEFAULT_HINTS, ...hintOverrides };

  /* The row whose Review tag was pressed. When its decision lands the tag stops being a button, and the focus
     it had (or the dialog would have given back to it) has nowhere to go; it goes to the row instead: the title
     button, or the row itself when the title is text. Checked after every render, so it works whether the page
     updates the row before or after it closes the dialog, and only ever takes focus that was lost (on `body`). */
  const root = React.useRef<HTMLDivElement>(null);
  const reviewing = React.useRef<string | null>(null);
  React.useEffect(() => {
    const id = reviewing.current;
    if (!id) return;
    const row = rows.find((r) => r.id === id);
    if (row?.status?.actionable && row.status.status === 'Review') return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    const target = root.current?.querySelector<HTMLElement>(`[data-av-focus="${CSS.escape(id)}"]`);
    reviewing.current = null;
    target?.focus();
  });
  const allColumns: Array<DataTableColumn<AVTableRow>> = [
    {
      key: 'title',
      label: 'Task Title',
      sortable: true,
      grow: true,
      width: '34%',
      /* The metadata (tag, domain, parent chip, counts) never shrinks or is cut, so a multipart row's cell cannot be narrower than that: the
         column's floor rises to fit it, and below it the table scrolls sideways. (The parent's brand edge is the table's `rowEdge`, at the row's far left.) */
      cellProps: (row) => (row.multipart ? { className: 'min-w-md' } : undefined),
      render: (row) => {
        const multipart = row.multipart;
        /* Click to copy the reference ("Copied" says so), as Figma's `_AV_Table_ID` draws it; opening the AV is the title's job, as in the Planning table. */
        /* `CopyText`'s own wrapper must not shrink either, or a narrow cell squeezes the reference under the title. */
        const reference = (
          <span className="flex shrink-0">
            <CopyText text={row.ref} className="whitespace-nowrap text-body-sm-regular text-text-tertiary" />
          </span>
        );
        /* One line, ellipsed. When it is cut, hovering or focusing it says the whole title. With `onOpen` it is the button that opens the AV: a button, not a whole-row click
           target (`DataTable` refuses those, and rightly: a row-wide target hides the real action from keyboards and screen readers). */
        const title = onOpen ? (
          <TitleButton row={row} onOpen={onOpen} />
        ) : (
          <TruncatedText className="text-label-sm-medium text-text-primary">{row.title}</TruncatedText>
        );
        /* Passed Product Domain sits right after the reference, in Figma's `_AV_Table_ID`. */
        const besa = (row.productPassed ?? row.besaPassed) && <Flag text="Passed Product Domain" tone="success" icon="seal-check" />;
        const details = (multipart || row.domain || row.flow || row.attachments || row.comments || row.rejected || row.backlogged) && (
          <div className="flex w-max items-center gap-2">
            {multipart && (
              <MultipartTableTag
                kind={multipart.kind}
                total={multipart.total}
                position={multipart.kind === 'child' ? multipart.position : undefined}
                parentRef={multipart.kind === 'child' ? multipart.parentRef : undefined}
                completed={multipart.kind === 'parent' ? multipart.completed : undefined}
              />
            )}
            {row.domain && (
              <Tag tone="brand" size="sm">
                {row.domain}
              </Tag>
            )}
            {row.flow && (
              <Tag
                tone="neutral"
                variant="tonal"
                size="sm"
                icon={<Icon name="git-branch" size="sm" aria-hidden="true" />}
              >
                {/* The name is heard, not shown: with it the details ran under the next column (decided 3 Dec 2026). */}
                <span className="sr-only">Flow: {row.flow.name}, </span>
                {row.flow.step}/{row.flow.of}
                {row.flow.state ? ` · ${FLOW_STATE_WORD[row.flow.state]}` : ''}
              </Tag>
            )}
            {multipart?.kind === 'child' && (
              <MultipartParentChip parentRef={multipart.parentRef} href={multipart.parentHref} onOpen={onOpenParent ? () => onOpenParent(row) : undefined} />
            )}
            <Count icon="paperclip" value={row.attachments ?? 0} noun="attachment" />
            <Count icon="chat-centered-text" value={row.comments ?? 0} noun="comment" />
            {row.rejected && <Flag text={`Rejected: ${row.rejected.reason}`} tone="critical" icon="warning" />}
            {row.backlogged && <Flag text={`Backlogged: ${row.backlogged.reason}`} tone="neutral" icon="info" />}
          </div>
        );

        /* Multipart or not, the row is the same: the reference, a rule and the title on top, and **one line of metadata under it**, starting at the cell's left edge.
           The multipart tag is the first thing on that line, 24 high like the domain tag beside it. (Figma draws the tag under the reference in a column of its own,
           with the details starting under the title; we deliberately do not. See "The layout is deliberately not Figma's" in `docs/av-table.md`.) */
        return (
          <div className="flex flex-col gap-1 py-4">
            <div className="flex items-center gap-2">
              {reference}
              {besa}
              <Divider orientation="vertical" className="h-4 shrink-0" />
              {title}
            </div>
            {details}
          </div>
        );
      },
    },
    {
      key: 'due',
      fit: true,
      width: '12%',
      label: 'Due Date',
      sortable: true,
      render: (row) =>
        row.due ? (
          <DueDateTag proximity={row.due.proximity} date={row.due.date}>
            {row.due.label}
          </DueDateTag>
        ) : null,
    },
    {
      key: 'urgency',
      fit: true,
      width: '11%',
      label: 'Urgency',
      hint: <ColumnHint text={hints.urgency} column="urgency" />,
      /* The tag carries Figma's own 8 of padding, so the cell gives it back to
         keep the column's left edge true. */
      render: (row) => (row.urgency ? <UrgencyTag urgency={row.urgency} className="-mx-2 max-w-none" /> : null),
    },
    {
      key: 'type',
      fit: true,
      width: '10%',
      label: 'Type',
      hint: <ColumnHint text={hints.type} column="type" />,
      render: (row) => (row.type ? <TypeTag type={row.type} className="-mx-2 max-w-none" /> : null),
    },
    {
      key: 'status',
      fit: true,
      width: '11%',
      label: 'Status',
      hint: <ColumnHint text={hints.status} column="status" />,
      render: (row) =>
        row.status ? (
          <StatusTag
            size="sm"
            {...row.status}
            /* Only the filled Review tag takes a press; StatusTag ignores it on any other. */
            onClick={
              onReview && row.status.actionable
                ? () => {
                    reviewing.current = row.id;
                    onReview(row);
                  }
                : undefined
            }
            actionLabel={`Review ${row.title}`}
          />
        ) : null,
    },
    {
      key: 'members',
      fit: true,
      width: '11%',
      label: 'Members',
      hint: <ColumnHint text={hints.members} column="members" />,
      render: (row) =>
        row.members?.length ? (
          <AvatarGroup people={row.members} size="md" max={2} label="Members" tooltips />
        ) : null,
    },
    {
      key: 'lastUpdated',
      fit: true,
      width: '12%',
      label: 'Last Updated',
      sortable: true,
      render: (row) => <span className="text-label-sm-medium text-text-tertiary">{row.lastUpdated}</span>,
    },
  ];

  const columns = dueDate ? allColumns : allColumns.filter((column) => column.key !== 'due');
  if (actions) {
    columns.push({
      key: 'actions',
      label: 'Actions',
      width: '72px' /* ds-lint-ignore — a `<col>` width, not a utility */,
      render: (row) => actions(row),
    });
  }

  const paginated = !loading && !message && page !== undefined && pageCount !== undefined && onPageChange !== undefined;

  const table = message ?? (
    <DataTable
      columns={loading ? columns.map((column) => ({ ...column, cellProps: undefined, render: () => LOADING_CELL[column.key] })) : columns}
      rows={loading ? PLACEHOLDERS : rows}
      loading={loading}
      selectAllLabel={selectAllLabel}
      sort={sort}
      onSortChange={onSortChange}
      selectable={selectable}
      selected={selected}
      onSelectedChange={(ids) => onSelectedChange?.(ids as string[])}
      /* Every checkbox says which AV it selects, not "row 3". */
      selectLabel={(row) => `Select ${row.ref}: ${row.title}`}
      unselectableReason={(row) => (row.viewOnly ? AV_VIEW_ONLY_REASON : undefined)}
      rowEdge={(row) => row.multipart?.kind === 'parent'}
      /* With no title button, the row itself is where focus returns after a review (see `reviewing`). */
      rowProps={
        onReview && !onOpen
          ? (row) => ({
              'data-av-focus': row.id,
              tabIndex: -1,
              className: 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stroke-focused',
            }) as React.HTMLAttributes<HTMLTableRowElement>
          : undefined
      }
      empty={empty}
      caption={caption}
      bare={Boolean(filters)}
    />
  );

  const footer = (onDeleteSelected || paginated) && (
    <div className="flex flex-wrap items-center justify-end gap-6">
      {/* Destructive, so it appears only when it has something to act on
          and says how many — a bare "Delete Selected" is an unanswerable
          question. */}
      {onDeleteSelected && !loading && !message && selected.length > 0 && (
        <Button variant="critical-primary" size="sm" onClick={() => onDeleteSelected(selected)}>
          {deleteSelectedLabel(selected.length)}
        </Button>
      )}
      {paginated && (
        <Pagination
          page={page}
          pageCount={pageCount}
          onChange={onPageChange}
          itemCount={itemCount}
          pageSize={pageSize}
          pageSizeOptions={pageSizeOptions}
          onPageSizeChange={onPageSizeChange}
        />
      )}
    </div>
  );

  /* With filters, the table, its filters and its pagination are one card; without, as before. */
  if (filters) {
    return (
      <TableCard ref={root} className={className} filters={filters} footer={footer || undefined} {...props}>
        {table}
      </TableCard>
    );
  }
  return (
    <div ref={root} className={cn('flex flex-col gap-6', className)} {...props}>
      {table}
      {footer}
    </div>
  );
}
AVTable.displayName = 'AVTable';
