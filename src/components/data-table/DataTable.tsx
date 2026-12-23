import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon, type IconName } from '../../atoms/icon';
import { Skeleton } from '../../atoms/skeleton';
import { Checkbox } from '../../atoms/checkbox';
import { Tooltip } from '../../atoms/tooltip';
import { TableEmpty } from '../table-empty';

/**
 * DataTable — the generic table: columns, rows, sortable headers, optional
 * row selection, an empty slot. The four VCP tables (Planning, Budget,
 * Holiday, Availability) will specialise this in `src/patterns/`; domain
 * columns and threshold logic belong there, never here.
 *
 * The export drew a CSS-grid of divs. Rebuilt on a real `<table>` — column
 * headers with `scope="col"`, `aria-sort` on the sorted one — because table
 * navigation (cell-by-cell, "column 3 of 7, Supplier") is assistive tech's
 * whole affordance for tabular data, and a div grid provides none of it.
 * Two API consequences:
 *
 * - **Sort has a direction.** The export's `sort?: string` could not say
 *   which way. Here `sort` is `{ key, direction }`, clicking a sorted header
 *   flips it, and the component still never sorts rows itself — the order of
 *   `rows` is the order rendered; sorting is the caller's (or the server's).
 * - **No `onRowClick`.** Same decision as Card, for the same reason: a
 *   whole-row click target hides the real action from keyboards and screen
 *   readers. Give a column a `render` with the actual link or button.
 *
 * **Everything reads left-aligned**, headers and cell values alike. There is no
 * `align` option: right-aligned numbers are a spreadsheet habit, and the VCP
 * design never draws them (design review, October 2026).
 *
 * **Headers are `label-lg`, sentence case.** They were `label-sm` uppercase
 * until 11 September 2026, which came from the original export and matched
 * nothing: every header in the VCP Figma library is drawn `ORIGINAL` case at
 * 14 medium, the AV table's nine included. Measured, not assumed —
 * docs/figma-audit.md, batch 5. Note that the repo's type ramp and Figma's
 * share names but not values: Figma's `label-sm` is 14, this repo's is 11.
 * Match by *value* when reading a spec off the canvas.
 *
 * `width` takes CSS widths for `<col>` ('120px', '30%'), not the export's ds-lint-ignore
 * grid tracks — '1fr' has no meaning in a table. Unsized columns share the
 * remainder. The container scrolls horizontally when the table cannot fit.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface DataTableColumn<Row> {
  key: string;
  label: string;
  /** CSS width for the `<col>` — '120px', '30%'. Unsized columns share the rest. ds-lint-ignore */
  width?: string;
  /**
   * **Never narrower than its content.** Cells and header stay on one line — not wrapped, not cut with
   * "…" — so the column's floor is its widest cell. Above that floor it shares the table's spare room
   * like any column (by its `width` weight, or its content's length without one); the table scrolls
   * sideways only when even the floors do not fit. Use it for tags, dates, avatars, counts: anything
   * whose length is the information.
   */
  fit?: boolean;
  /**
   * **The column that gives way.** Its content truncates with "…" as the table narrows, down to a floor
   * (16rem) — below which the table scrolls sideways instead. Use it once, for the long text (an Added
   * Value's title) that is almost always longer than its header. Give it a `width` weight to say how
   * much of the spare room it takes; with none it takes what the others leave.
   */
  grow?: boolean;
  /**
   * A floor for the column's width, as a CSS length (`'11.5rem'`): the table scrolls sideways before it goes narrower. For a column that is not `fit` (it may wrap) and not `grow` (it does not
   * truncate), like a name that should not be squeezed into three lines. ds-lint-ignore
   */
  minWidth?: string;
  sortable?: boolean;
  /**
   * Rendered after the label and **before** the sort arrows — a tooltip
   * trigger, a count, a badge: "Label ⓘ ⇅". It is outside the sort button,
   * because a header that both sorts and explains would otherwise nest one
   * interactive element inside another, which is invalid and unreachable by
   * keyboard.
   */
  hint?: React.ReactNode;
  /**
   * A control that lives in the header instead of a visible label — the Users table's "+ New User". The `label` stays as
   * the column's name for assistive tech, visually hidden. Not for sortable columns. **An `action` column is the actions
   * column: its header control sits at the end, with room above and below it** (its cells align there too — see `cellProps`).
   */
  action?: React.ReactNode;
  /** Cell content. Defaults to `row[key]` rendered as text. */
  render?: (row: Row) => React.ReactNode;
  /**
   * Extra attributes for this column's `<td>` in a row — a class that lets something fill the whole cell
   * (an animated highlight), a pointer handler on the cell rather than its content. `className` is merged
   * with the cell's own; the handlers are yours.
   */
  cellProps?: (row: Row) => React.HTMLAttributes<HTMLTableCellElement> | undefined;
}

export interface DataTableSort {
  key: string;
  direction: 'asc' | 'desc';
}

export interface DataTableProps<Row extends { id?: string | number }>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  columns: ReadonlyArray<DataTableColumn<Row>>;
  /** Rendered in the order given — sorting is the caller's job. */
  rows: readonly Row[];
  /** The column and direction the caller sorted by. */
  sort?: DataTableSort;
  /** Clicking an unsorted sortable header asks for `asc`; clicking again flips. */
  onSortChange?: (sort: DataTableSort) => void;
  /** Drops the table's own border, radius and fill, for a table inside a `TableCard` (which draws them, with the filters and pagination, in one card). */
  bare?: boolean;
  /** Adds the leading checkbox column with a select-all header. */
  selectable?: boolean;
  /**
   * Selected row ids (`row.id`, falling back to the row index). May hold rows that are not in `rows` (another page, a
   * filter): the header checkbox reflects only the rows shown, and select-all adds or removes only those.
   */
  selected?: ReadonlyArray<string | number>;
  onSelectedChange?: (ids: Array<string | number>) => void;
  /**
   * Accessible name for a row's checkbox. Give it the row's real name —
   * "Select AV-2041" — or every checkbox announces alike.
   */
  selectLabel?: (row: Row) => string;
  /**
   * Why a row can't be selected, for a row that can't; `undefined` for one that can. Its checkbox is then disabled, with the reason in a
   * tooltip that a keyboard reaches too (the box stays in the tab order, `aria-disabled`). Select-all skips these rows, and the header is
   * fully ticked once every row that can be selected is.
   */
  unselectableReason?: (row: Row) => string | undefined;
  /**
   * What the header checkbox selects, when that needs saying: "Select all on this page". It is then the checkbox's name **and** a tooltip on it. Left out, it is named "Select all rows"
   * and has no tooltip.
   */
  selectAllLabel?: string;
  /** The rows are placeholders: select-all can't be used and each row's checkbox is a skeleton. The cells' own skeletons are the caller's. */
  loading?: boolean;
  /** Shown when `rows` is empty. Defaults to a generic `TableEmpty`; pass the table's own (`<TableEmpty noun="accounts" icon="users" />`) so it names what is missing. */
  empty?: React.ReactNode;
  /** 44 rows instead of 56 — audit-style density. */
  dense?: boolean;
  /** Names the table for assistive tech. Strongly encouraged. */
  caption?: string;
  /**
   * Extra attributes for a row's `<tr>` — a drag source, a data attribute. `className` is merged with
   * the row's own; the handlers are yours. The row stays a plain row: nothing here makes it a control.
   */
  rowProps?: (row: Row) => React.HTMLAttributes<HTMLTableRowElement>;
  /**
   * A 6 brand edge at the row's **far left**, before the checkbox when the table has one (a multipart parent). It is drawn over the row's first cell, not as a border on the row: a border on a
   * row of a collapsed table nudges the whole table (the header too) to make room for it, and a pseudo-element on the `<tr>` is taken for an extra cell. It takes no room.
   */
  rowEdge?: (row: Row) => boolean;
}

const headerCell = 'h-11 bg-surface-canvas px-2 text-left align-middle first:pl-4 last:pr-4';

/* Label and hint side by side. `gap-1.5` is the Figma header's own 6. */
const headerInner = 'flex items-center gap-1.5';

/**
 * The glyph that explains a column — Figma's header `ⓘ` (or, with `icon="function"`, the ƒ in a ring that marks a formula column). Pass it as a
 * column's `hint`: it sits beside the label, outside the sort button, and opens
 * `text` in a tooltip on hover **and** on keyboard focus. There is no default
 * copy; the product says what the column is for. With no `text` it renders
 * nothing, so a conditional hint needs no conditional.
 */
export function ColumnHint({
  text,
  column,
  icon = 'info',
}: {
  text?: React.ReactNode;
  column: string;
  /** The glyph. `info` (ⓘ) by default; the Planning table marks its editable, formula-linked columns with `function`. */
  icon?: IconName;
}) {
  if (!text) return null;
  return (
    <Tooltip
      content={
        typeof text === 'string' && text.includes('\n')
          ? text.split('\n').map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))
          : text
      }
      placement="bottom"
      wide={typeof text !== 'string' || text.includes('\n')}
    >
      <button
        type="button"
        aria-label={`About ${column}`}
        className={cn(
          'grid size-4 shrink-0 place-items-center rounded-sm',
          /* `function` is the formula columns' mark (Figma's `_function_tooltip_icon`): a ƒ in a ring, in
             brand blue, where the info glyph is a quiet grey. */
          icon === 'function'
            ? 'text-text-brand-medium hover:text-text-brand-strong'
            : 'text-text-tertiary hover:text-text-secondary',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
        )}
      >
        {icon === 'function' ? (
          /* The ring is drawn as wide as the ⓘ's own circle (12 inside its 16), so the two marks match. */
          <span className="grid size-3 place-items-center rounded-pill border border-current">
            <Icon name="function" size={10} />
          </span>
        ) : (
          <Icon name={icon} size="sm" />
        )}
      </button>
    </Tooltip>
  );
}

export function DataTable<Row extends { id?: string | number }>({
  className,
  columns,
  rows,
  sort,
  onSortChange,
  selectable,
  selected = [],
  onSelectedChange,
  selectLabel,
  unselectableReason,
  selectAllLabel,
  loading,
  empty,
  dense,
  caption,
  rowProps,
  rowEdge,
  bare,
  ...props
}: DataTableProps<Row>) {
  /* A table that scrolls sideways has to be reachable by keyboard, or someone who cannot use a mouse cannot see the rest. When it has a control in it, tabbing through the controls scrolls it into view; when it has
     none (a table of text), the scroller itself takes a tab stop — and only while it actually scrolls, so a table that fits adds nothing. */
  const scroller = React.useRef<HTMLDivElement>(null);
  const [needsStop, setNeedsStop] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    const measure = () => {
      const scrolls = el.scrollWidth > el.clientWidth;
      const hasControl = !!el.querySelector('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
      setNeedsStop(scrolls && !hasControl);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [rows, columns]);

  const rowId = (row: Row, index: number) => row.id ?? index;
  /* The header speaks for the rows on screen, by which of them are selected, not by a count: `selected` may also
     hold rows another page or filter is hiding, and those are never changed from here. */
  /* A row that can't be selected is left out of what select-all changes and of what the header counts. */
  const shownIds = rows.flatMap((r, i) => (unselectableReason?.(r) ? [] : [rowId(r, i)]));
  const shownOn = shownIds.filter((id) => selected.includes(id)).length;
  const allOn = shownIds.length > 0 && shownOn === shownIds.length;
  const someOn = shownOn > 0 && !allOn;

  const toggleAll = () =>
    onSelectedChange?.(
      allOn
        ? selected.filter((id) => !shownIds.includes(id))
        : [...selected, ...shownIds.filter((id) => !selected.includes(id))],
    );
  const toggleOne = (id: string | number) =>
    onSelectedChange?.(
      selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id],
    );

  const requestSort = (key: string) =>
    onSortChange?.({
      key,
      direction: sort?.key === key && sort.direction === 'asc' ? 'desc' : 'asc',
    });

  const selectAll = (
    <Checkbox
      aria-label={selectAllLabel ?? 'Select all rows'}
      checked={allOn}
      indeterminate={someOn}
      disabled={loading || shownIds.length === 0}
      onChange={toggleAll}
    />
  );

  return (
    <div
      ref={scroller}
      /* A scrolling region with no control in it is a tab stop (and a named region, from the caption), so the arrow keys can scroll it. */
      tabIndex={needsStop ? 0 : undefined}
      role={needsStop && caption ? 'region' : undefined}
      aria-label={needsStop && caption ? caption : undefined}
      className={cn(
        'overflow-x-auto font-sans',
        /* Inside a `TableCard` (`bare`) the card draws the border and fill, but the table keeps its own corners so a header band or hovered row is not square against the card's padding. */
        bare ? 'rounded-md' : 'rounded-md border border-stroke-subtle bg-surface-elevated',
        needsStop && 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stroke-focused',
        className,
      )}
      {...props}
    >
      <table className="w-full border-collapse">
        {caption && <caption className="sr-only">{caption}</caption>}
        <colgroup>
          {/* The checkbox column is a fixed 40 gutter. */}
          {selectable && <col style={{ width: '40px' }} /> /* ds-lint-ignore */}
          {columns.map((c) => (
            <col key={c.key} style={c.width ? { width: c.width } : undefined} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b border-stroke-subtle">
            {selectable && (
              <th scope="col" className={headerCell}>
                {selectAllLabel ? (
                  /* The tooltip is the checkbox's own name, so it is not described again. */
                  <Tooltip content={selectAllLabel} describe={false} disabled={loading}>
                    {selectAll}
                  </Tooltip>
                ) : (
                  selectAll
                )}
              </th>
            )}
            {columns.map((c) => {
              const sorted = sort?.key === c.key;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={
                    sorted ? (sort!.direction === 'asc' ? 'ascending' : 'descending') : undefined
                  }
                  className={cn(headerCell, columnSizing(c), c.action && 'h-auto py-3')}
                  style={c.minWidth ? { minWidth: c.minWidth } : undefined}
                >
                  {/* Label, then the hint, then the sort arrows — in that order, as
                      Figma draws a header that has both. The sort button is the
                      label alone; its `::after` stretches over the whole row so a
                      click on the arrows sorts too, and the hint (raised above the
                      overlay) keeps its own click. One tab stop per control. */}
                  <span className={cn(headerInner, 'group/sort relative w-fit', c.action && 'ml-auto')}>
                    {c.sortable ? (
                      <button
                        type="button"
                        onClick={() => requestSort(c.key)}
                        className={cn(
                          'rounded-sm text-label-sm-medium text-text-secondary transition-colors',
                          'group-hover/sort:text-text-primary',
                          'after:absolute after:-inset-1 after:rounded-sm',
                          'focus-visible:after:outline-2 focus-visible:after:outline-offset-0 focus-visible:after:outline-stroke-focused',
                        )}
                      >
                        {c.label}
                      </button>
                    ) : c.action ? (
                      <>
                        <span className="sr-only">{c.label}</span>
                        {c.action}
                      </>
                    ) : (
                      <span className="text-label-sm-medium text-text-secondary">{c.label}</span>
                    )}
                    {c.hint && <span className="relative z-10 inline-flex">{c.hint}</span>}
                    {c.sortable && (
                      /* Figma's `_AV_Table_Sort`: arrows-down-up unsorted,
                         sort-ascending / sort-descending sorted — 20, in
                         text.secondary like the label. aria-sort carries the
                         fact; the glyph is decoration, and it is not a second
                         button — the label's overlay is what you click. */
                      <Icon
                        name={
                          sorted
                            ? sort!.direction === 'asc'
                              ? 'sort-ascending'
                              : 'sort-descending'
                            : 'arrows-down-up'
                        }
                        size="md"
                        className="shrink-0 text-text-secondary transition-colors group-hover/sort:text-text-primary"
                      />
                    )}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (selectable ? 1 : 0)}
                className="px-4 py-12 text-center text-body-sm-regular text-text-tertiary"
              >
                {empty ?? <TableEmpty />}
              </td>
            </tr>
          ) : (
            rows.map((row, i) => {
              const id = rowId(row, i);
              const extra = rowProps?.(row);
              const edged = rowEdge?.(row) ?? false;
              const reason = selectable ? unselectableReason?.(row) : undefined;
              return (
                <tr
                  key={id}
                  {...extra}
                  className={cn(
                    'border-b border-stroke-subtle transition-colors last:border-b-0',
                    'hover:bg-surface-brand-base',
                    selected.includes(id) && 'bg-surface-brand-base',
                    extra?.className,
                  )}
                >
                  {selectable && (
                    <td className={cn(cell(dense), edged && ROW_EDGE)}>
                      {loading ? (
                        /* 12 in, where a checkbox draws its box inside its 40 target. */
                        <Skeleton width={16} height={16} className="ml-3" />
                      ) : reason ? (
                        <Tooltip content={reason}>
                          <Checkbox aria-label={selectLabel?.(row) ?? `Select row ${id}`} aria-disabled checked={false} readOnly />
                        </Tooltip>
                      ) : (
                        <Checkbox
                          aria-label={selectLabel?.(row) ?? `Select row ${id}`}
                          checked={selected.includes(id)}
                          onChange={() => toggleOne(id)}
                        />
                      )}
                    </td>
                  )}
                  {columns.map((c, columnIndex) => (
                    <td
                      key={c.key}
                      {...c.cellProps?.(row)}
                      style={c.minWidth ? { ...c.cellProps?.(row)?.style, minWidth: c.minWidth } : c.cellProps?.(row)?.style}
                      className={cn(cell(dense), 'text-left', columnSizing(c), edged && !selectable && columnIndex === 0 && ROW_EDGE, c.cellProps?.(row)?.className)}
                    >
                      {c.render
                        ? c.render(row)
                        : ((row as Record<string, unknown>)[c.key] as React.ReactNode)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

/* 56 rows by default, 44 dense — the export's two densities, as min-heights so
   a tall cell can grow. */
/* `fit`: no wrapping, so the column's floor is its content. `grow`: `max-w-0` so its own content truncates
   instead of widening the column, with a floor of its own — and the rest of the row unless it was given a
   `width` weight. */
const columnSizing = (c: { fit?: boolean; grow?: boolean; width?: string }) =>
  c.grow ? cn('min-w-64 max-w-0', !c.width && 'w-full') : c.fit ? 'whitespace-nowrap' : undefined;

/* Figma's `Multipart Parent=Yes`: a 6 border in surface.brand.medium, drawn over the first cell. */
const ROW_EDGE = 'relative before:absolute before:inset-y-0 before:start-0 before:w-1.5 before:bg-surface-brand-medium';

const cell = (dense?: boolean) =>
  cn(
    'px-2 align-middle text-body-sm-regular text-text-secondary first:pl-4 last:pr-4',
    dense ? 'h-11' : 'h-14',
  );
