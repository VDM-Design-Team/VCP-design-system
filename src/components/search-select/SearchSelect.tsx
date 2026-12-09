import * as React from 'react';
import { cn } from '../../lib/cn';
import { Avatar } from '../../atoms/avatar';
import { Button } from '../../atoms/button';
import { CheckboxMark } from '../../atoms/checkbox';
import { Icon, type IconName } from '../../atoms/icon';
import { Spinner } from '../../atoms/spinner';
import { Input } from '../../atoms/input';
import { Tag, type TagTone } from '../../atoms/tag';

/* Layout maths, not styling: the gap between field and panel (what `mt-1.5` was), and how near the
   screen's edge the panel may come. */
const PANEL_GAP = 6;
const SCREEN_EDGE = 8;

/** Where the open panel sits on screen: one of `top` / `bottom`, its left edge, and the field's width. */
interface PanelSpot {
  top?: number;
  bottom?: number;
  left: number;
  minWidth: number;
}

/**
 * SearchSelect — the system's dropdown for picking from a list that is too long,
 * or too rich, for the native `Select`: people, tags, statuses. **One field, one
 * panel.** The field shows what is picked; pressing it opens a panel with an
 * optional search box over the rows.
 *
 * - **One or several.** A pick closes the panel and the picked row carries a
 *   trailing check (the default). With `multiple`, a pick toggles, the panel
 *   stays open and each row leads with a checkbox.
 * - **The field shows the value**: the name, "3 selected", or with
 *   `display="tags"` a removable tag per pick. Tags stay on one line: the ones
 *   that fit show, a "+N" stands for the rest (a long label is cut with "…", its
 *   ✕ stays), and "+N" opens the field out to show every tag, each removable
 *   where it stands. It folds back on a click away, Escape, Tab out or "Show
 *   less" — never because a tag was removed.
 * - **Search is in the panel, never in the field.** It is on by default
 *   (`searchable={false}` for a short list) and filters the options you pass.
 *   See "Decisions" in docs/search-select.md before changing that: it is the
 *   point of this component.
 * - **Rows** can be grouped under headings (`group`) and disabled, and say what
 *   they are with `rows`: plain `text` (the default), `avatar` (people),
 *   `icon` (a glyph and text) or `tag` (each row drawn as a `Tag`). For
 *   anything else, `renderOption` draws a row's content; the checkbox, the
 *   check, the states and the ARIA stay the component's.
 * - **`selectAll`** (multiple) leads the rows with "Select all": it ticks every
 *   option that can be picked, or clears them once all are, and its box is
 *   mixed while some are (decided 8 Dec 2026, for Handoff Flows' Assign to).
 * - **`onePerGroup`** (multiple, grouped) is one pick in each group: no checkboxes, the picked row
 *   highlighted, a pick replaces the group's last one and closes the panel (AV VCP-14316's Tags,
 *   decided 8 Dec 2026).
 * - **`confirm`** (multiple) drafts the ticks behind a Clear all / Apply
 *   footer: `onChange` fires only on Apply, and Escape or a click away throws
 *   the draft out.
 *
 * The panel is `Menu`'s dropdown — the same surface, edge, radius, shadow and
 * 4 of padding, with rows built like `Menu`'s items (40 tall, `radius.sm`,
 * `label-sm-medium`, `brand.faint` on hover) — plus the boxed search field of
 * Figma's Edit Viewers dropdown (`7457:91275`). Group headings, the checkbox
 * rows and the Apply footer come from the filter menus (`Filters` page).
 *
 * **The wiring.** The trigger is a `<button aria-haspopup="listbox">`. With
 * search, opening moves focus to the search field, which is the combobox
 * (`aria-controls`, `aria-activedescendant`, `aria-autocomplete="list"`) over a
 * `listbox` of `option`s (`aria-multiselectable` when `multiple`). Without
 * search the trigger itself is the select-only combobox and keeps focus.
 * ArrowUp and ArrowDown move, Enter picks, Escape closes and returns focus to
 * the trigger, Tab closes, a click away closes. Rows pick on a prevented
 * `mousedown`, so a click never blurs the field. The tags' ✕ buttons sit beside
 * the trigger, never inside it, and the trigger is a `<button>` so a `Field`
 * label's `htmlFor` reaches it.
 *
 * A click inside the panel that lands on nothing does nothing: the field keeps
 * focus and the panel stays open. The panel is as wide as its longest row (at
 * least the field's width and at most 24rem; a longer label is cut with "…") and
 * floats above the page, placed from the field's position on screen, so a dialog
 * or a panel that scrolls cannot cut it off. It opens under the field, or above
 * it when the screen has no room below and more above, and it moves left to stay
 * on screen. The side is chosen as it opens and kept while it is open, so
 * filtering the list does not make it jump. When neither side has room for all
 * of it, it takes the roomier one and the list gets shorter and scrolls. (It sat under the field whatever
 * the room, clipped by any `overflow: hidden` ancestor, until November 2026.)
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface SearchSelectOption {
  value: string;
  /** A string on purpose: the row, search, and the avatar's initials all use it (and the field too, unless `shortLabel` is set). */
  label: string;
  /**
   * What the field, the tags and the announcements say when the row's `label` is too long for them —
   * "C33" in the field for a row that reads "C33 (25/05/2026 - 08/06/2026)". Search still matches
   * the full `label`.
   */
  shortLabel?: string;
  /** Rows sharing a `group` sit under one heading, in the order first seen; ungrouped rows lead. */
  group?: string;
  disabled?: boolean;
  /** `rows="avatar"`: a photo for the avatar. Without one the avatar shows initials. */
  src?: string;
  /** `rows="avatar"`: the "Unassigned" row, a person glyph instead of an avatar. */
  unassigned?: boolean;
  /** `rows="icon"`: the glyph before the label. */
  icon?: IconName;
  /** `rows="tag"`: the tag's tone. Defaults to `neutral`. */
  tone?: TagTone;
}

/** What a row looks like. `text` is plain; the others add one thing to it. */
export type SearchSelectRows = 'text' | 'avatar' | 'icon' | 'tag';

/** What `renderOption` is told about the row it draws. */
export interface SearchSelectRowState {
  selected: boolean;
  /** The keyboard or pointer is on this row. */
  active: boolean;
}

export type SearchSelectDisplay = 'summary' | 'tags';

interface SearchSelectBase
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** Strings are shorthand for `{ value, label }`. */
  options?: ReadonlyArray<string | SearchSelectOption>;
  /** Shown in the field while nothing is picked. */
  placeholder?: string;
  /** Show the search box in the panel. On by default; turn it off for a short list. */
  searchable?: boolean;
  /** The search box's placeholder and accessible name. */
  searchPlaceholder?: string;
  /** What the panel says when there are no rows. */
  emptyText?: string;
  /**
   * What each row looks like: `text` (default), `avatar` (people), `icon` (a glyph and
   * text) or `tag` (each row drawn as a `Tag`).
   */
  rows?: SearchSelectRows;
  /**
   * Draws a row's content yourself, replacing what `rows` would. The checkbox or check,
   * the hover and pressed states, the keyboard and the ARIA are still the component's, so
   * keep it to content: no buttons or links in there.
   */
  renderOption?: (option: SearchSelectOption, state: SearchSelectRowState) => React.ReactNode;
  disabled?: boolean;
  /** `sm` 32 tall, `compact` 36, `md` 40 (default), as `Select`. */
  size?: 'sm' | 'compact' | 'md';
  /** The resting edge, as `Input` and `Select`: `strong` (default) or `neutral` (lighter; a deliberate exception for a row of filters). An error, a warning and focus still win. */
  edge?: 'strong' | 'neutral';
  /**
   * The weight of a chosen value: `medium` (the default — a chosen value reads heavier than the placeholder) or
   * `regular`, which a **filter** uses so a row of filters sits quietly. The placeholder is regular either way.
   */
  emphasis?: 'regular' | 'medium';
  /**
   * Words before what is picked, once something is: "Assignee" makes the field read "Assignee: Amy Lee" (or "Assignee: 2 selected"), so a filled field still says what it filters. The placeholder stays as it is.
   * Visual only: the trigger is already named by its label and then its value, so a screen reader is not told twice. Summary display only (tags have no summary).
   */
  valuePrefix?: string;
  /**
   * A glyph before the value, in `text.subtle`: the calendar on the Kanban Board's cycle field. Decorative; the field is
   * named by its label. Not with `display="tags"`.
   */
  leadingIcon?: IconName;
  /**
   * A glyph before the picked value, drawn by the caller: the type's or the urgency's own glyph in `DetailCard`'s
   * fields, so the field shows what its row showed. Decorative: draw it `aria-hidden`, since the value's words name it.
   * One pick only; while something is picked it takes the place of `leadingIcon`.
   */
  valueGlyph?: (value: string) => React.ReactNode;
  /** Fill the container's width. Off by default, as `Input` and `Select`; the panel still grows to its rows. */
  fullWidth?: boolean;
  /**
   * The rows are on their way: the field is `aria-busy`, a spinner stands in for the caret, and
   * the panel says "Loading…" in place of the rows.
   */
  loading?: boolean;
  /**
   * Search happens on your server: called with the text on every change in the search box (and
   * with `''` when the panel opens), and the component then stops filtering `options` itself, so
   * you pass what matches. Debounce it on your side; pair it with `loading` while the request runs.
   * A pick keeps its name after it drops out of `options` (the field remembers every option it has
   * been given); for a value set before any search, include its option in the first `options`.
   */
  onSearch?: (query: string) => void;
  /** What the panel says while `loading`. */
  loadingText?: string;
  /**
   * Draws the field as plain text inside a bar rather than as a bordered input: no
   * border or fill, the value semibold with a brand caret, a tint on hover. For a
   * picker that lives in another control's toolbar (the Gantt chart's period bar), where
   * a boxed field would fight the bar. One line, one pick. The field hugs its value and centres in the width you give the control, and the panel opens from that width's left edge.
   */
  inline?: boolean;
  /** Critical border + `aria-invalid`. Pair with a visible message (or use `error`). */
  invalid?: boolean;
  /**
   * An error message under the field, in the critical colour. Implies `invalid` and is
   * announced with the field (`aria-describedby`).
   */
  error?: React.ReactNode;
  /**
   * A caution under the field, in the warning colour: the pick is allowed but worth a second
   * look ("This assignee is busy during the selected dates, but can still be assigned"). The
   * border turns warning; `error` wins if both are set.
   */
  warning?: React.ReactNode;
  /**
   * Groups fold: each heading becomes a button (`aria-expanded`) with a caret, and a folded
   * group's rows leave the list — and the arrow keys. While there is a search query every group
   * with a match shows, folded or not, so a search never hides its own results.
   */
  collapsibleGroups?: boolean;
  /** Group names that start folded, with `collapsibleGroups`. */
  defaultCollapsedGroups?: readonly string[];
  /**
   * Draws a group heading's content yourself (a status dot beside the name), replacing the
   * plain name. The button, caret and ARIA stay the component's.
   */
  renderGroupHeading?: (name: string, state: { collapsed: boolean }) => React.ReactNode;
  /**
   * A line above the rows, inside the panel, with a divider under it — "Availability is unknown.
   * Pick a start date first." Rows still follow it.
   */
  panelNotice?: React.ReactNode;
  /** Id of the trigger button, for a `Field` label's `htmlFor`. */
  id?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

export interface SearchSelectSingleProps extends SearchSelectBase {
  multiple?: false;
  /** The picked `value`. `''` shows the placeholder. Uncontrolled when omitted. */
  value?: string;
  onChange?: (value: string) => void;
  /**
   * With a value picked, a ✕ before the caret empties the field (`onChange('')`) and gives focus back to
   * it, as Figma's Manage filters draw it ("Filter by Assignee and Clear", `940:171256`). Its name is
   * "Clear" and the field's label ("Clear Assignee"), or what you pass here.
   */
  clearable?: boolean | string;
  display?: never;
  onePerGroup?: never;
  selectAll?: never;
  confirm?: never;
  applyLabel?: never;
  clearLabel?: never;
}

export interface SearchSelectMultipleProps extends SearchSelectBase {
  /** Several picks: a pick toggles and the panel stays open. */
  multiple: true;
  /** The picked values. Uncontrolled (empty to start) when omitted. */
  value?: readonly string[];
  /** The next array. With `confirm`, only on Apply. */
  onChange?: (value: string[]) => void;
  /** How the field shows the picks. */
  display?: SearchSelectDisplay;
  /**
   * One pick in each `group`, as the AV's Tags field has it ("Category · pick one", "Domain Tags · optional"; AV VCP-14316,
   * decided 8 Dec 2026). The rows carry no checkbox: each group's pick is the highlighted row. A pick replaces the one before
   * it in its group and **closes the panel**, focus back on the field, so the field shows what was added; open it again for the
   * next. Picking the highlighted row again changes nothing; a pick is removed by its tag's ✕ (`display="tags"`). The picks
   * keep the rows' order. Not with `selectAll`, `confirm` or `collapsibleGroups`.
   */
  onePerGroup?: boolean;
  /**
   * A first row, "Select all" (or the text given), that ticks every option that can be picked, or clears them once all
   * are; its box is mixed while some are. Disabled options keep their state. Hidden while a search is typed (it is all
   * or nothing), and not drawn with `collapsibleGroups`.
   */
  selectAll?: boolean | string;
  clearable?: never;
  /** Draft the ticks in the panel, with a Clear all / Apply footer. */
  confirm?: boolean;
  applyLabel?: string;
  clearLabel?: string;
}

export type SearchSelectProps = SearchSelectSingleProps | SearchSelectMultipleProps;

/* A row, as `Menu`'s items: tinted while active, pressed darker, greyed when it can't be picked. */
const rowClass = (active: boolean, disabled?: boolean) =>
  cn(
    'flex min-h-10 cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-label-sm-medium text-text-secondary',
    active && 'bg-surface-brand-faint text-text-primary',
    !disabled && 'active:bg-surface-brand-subtle',
    disabled && 'cursor-not-allowed text-text-disabled',
  );

const normalize = (o: string | SearchSelectOption): SearchSelectOption =>
  typeof o === 'string' ? { value: o, label: o } : o;

/* What the `rows` presets put in a row, between the checkbox and the check. */
function rowContent(option: SearchSelectOption, rows: SearchSelectRows): React.ReactNode {
  const label = <span className="min-w-0 truncate">{option.label}</span>;
  switch (rows) {
    case 'avatar':
      return (
        <>
          {option.unassigned ? (
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-neutral-subtle text-text-secondary"
            >
              <Icon name="user" size="sm" />
            </span>
          ) : (
            <Avatar size="sm" name={option.label} src={option.src} />
          )}
          {label}
        </>
      );
    case 'icon':
      return (
        <>
          {option.icon && (
            <Icon name={option.icon} size="sm" aria-hidden="true" className="shrink-0 text-text-secondary" />
          )}
          {label}
        </>
      );
    case 'tag':
      return (
        <Tag size="sm" tone={option.tone ?? 'neutral'} className="min-w-0">
          {option.label}
        </Tag>
      );
    default:
      return label;
  }
}

export const SearchSelect = React.forwardRef<HTMLDivElement, SearchSelectProps>(
  (
    {
      className,
      options = [],
      multiple,
      value,
      onChange,
      display = 'summary',
      onePerGroup,
      selectAll,
      confirm,
      applyLabel = 'Apply',
      clearLabel = 'Clear all',
      clearable,
      placeholder = 'Select…',
      searchable = true,
      searchPlaceholder = 'Search',
      emptyText = 'No matches',
      rows = 'text',
      renderOption,
      disabled,
      inline,
      size = 'md',
      edge = 'strong',
      emphasis = 'medium',
      valuePrefix,
      leadingIcon,
      valueGlyph,
      fullWidth = false,
      loading,
      onSearch,
      loadingText = 'Loading…',
      invalid,
      'aria-invalid': ariaInvalid,
      error,
      warning,
      collapsibleGroups,
      defaultCollapsedGroups,
      renderGroupHeading,
      panelNotice,
      id,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
      onBlur,
      onKeyDown: onWrapperKeyDown,
      ...props
    },
    ref,
  ) => {
    const listId = React.useId();
    const tagsId = React.useId();
    const errorId = React.useId();
    const valueId = React.useId();
    const generatedTriggerId = React.useId();
    const triggerId = id ?? generatedTriggerId;
    const wrapperRef = React.useRef<HTMLDivElement>(null);
    const fieldRef = React.useRef<HTMLDivElement>(null);
    const rowRef = React.useRef<HTMLDivElement>(null);
    const toggleRef = React.useRef<HTMLButtonElement | null>(null);
    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const searchRef = React.useRef<HTMLInputElement>(null);
    const panelRef = React.useRef<HTMLDivElement>(null);
    const listRef = React.useRef<HTMLDivElement>(null);
    /* Focus the next place after a tag is removed or "+N" is pressed, since the
       focused control is replaced; a blur in the meantime must not fold the field. */
    const pendingFocus = React.useRef<{ tag: string | null } | { toggle: true } | null>(null);
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const [active, setActive] = React.useState(0);
    const [inner, setInner] = React.useState<readonly string[]>([]);
    /* The panel's working copy while `confirm` is on. */
    const [draft, setDraft] = React.useState<readonly string[]>([]);
    /* Tags: opened out to show all of them, how many fit on one line, and whether
       the opened-out tags actually wrap (else there is nothing to fold back). */
    const [expanded, setExpanded] = React.useState(false);
    const [fit, setFit] = React.useState<number | null>(null);
    const [wrapped, setWrapped] = React.useState(false);
    const [tick, setTick] = React.useState(0);
    const [announce, setAnnounce] = React.useState('');

    const all = options.map(normalize);
    /* Every option this field has been given, by value. With `onSearch` the page swaps `options`
       for each search, so a pick can drop out of the current list; its name and tone still come
       from here, not the raw value. */
    const seen = React.useRef(new Map<string, SearchSelectOption>());
    all.forEach((o) => seen.current.set(o.value, o));
    const optionOf = (v: string) => all.find((x) => x.value === v) ?? seen.current.get(v);
    /* What the field, the tags and the announcements say: the short label when there is one. */
    const labelOf = (v: string) => {
      const o = optionOf(v);
      return o ? (o.shortLabel ?? o.label) : v;
    };
    const committed: readonly string[] =
      value === undefined ? inner : multiple ? (value as readonly string[]) : value ? [value as string] : [];
    const shown = multiple && confirm && open ? draft : committed;
    /* Invalid by the prop, by an `error`, or by the `aria-invalid` a `Field` with an error puts on its control. */
    const isInvalid = !!invalid || !!error || ariaInvalid === true || ariaInvalid === 'true';
    const isWarning = !isInvalid && !!warning;
    const [collapsedGroups, setCollapsedGroups] = React.useState<readonly string[]>(
      defaultCollapsedGroups ?? [],
    );

    /* Rows in the order they are drawn: ungrouped first, then each group in the order first seen.
       Arrow keys, Home / End and the active row all index this list, so they match the screen. */
    const arrange = (rows: SearchSelectOption[]) => {
      /* Not `sort`: it sends `undefined` (the ungrouped rows' name) to the end without asking. */
      const names: string[] = [];
      rows.forEach((o) => {
        if (o.group && !names.includes(o.group)) names.push(o.group);
      });
      return [...rows.filter((o) => !o.group), ...names.flatMap((name) => rows.filter((o) => o.group === name))];
    };
    const arranged = arrange(all);
    /* Everything the search lets through, folded or not: the headings are drawn from this. */
    const shownRows = arrange(
      searchable && query && !onSearch
        ? all.filter((o) => {
            /* Every word typed must be in the label, in any order: "Aug 2026" finds "C37 (Jul 20, 2026 - Aug 03, 2026)". One word is a plain contains. */
            const label = o.label.toLowerCase();
            return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => label.includes(word));
          })
        : all,
    );
    /* A folded group's rows are not on screen, so they are not in the list the keys walk. A search
       unfolds everything it matched. */
    const folded = (o: SearchSelectOption) =>
      !!collapsibleGroups && !!o.group && !query && collapsedGroups.includes(o.group);
    /* Select all leads the rows when there is no search, the first stop for the keys. Its value starts with a NUL, so it
       can't clash with an option's. */
    const hasAllRow = !!multiple && !!selectAll && !collapsibleGroups && all.length > 0;
    const allRow: SearchSelectOption | null =
      hasAllRow && !query ? { value: '\u0000all', label: typeof selectAll === 'string' ? selectAll : 'Select all' } : null;
    const list = [...(allRow ? [allRow] : []), ...shownRows.filter((o) => !folded(o))];
    const firstEnabled = (rows: SearchSelectOption[]) => Math.max(0, rows.findIndex((o) => !o.disabled));
    const activeIndex = Math.min(active, list.length - 1);
    const activeOption = list[activeIndex];
    /* Index-based ids: values are arbitrary strings. */
    const optionId = (i: number) => `${listId}-opt-${i}`;
    /* With foldable groups the heading is a button, and a listbox may hold only options, so each
       group is its own listbox with its heading beside it and the field controls all of them. */
    const groupListId = (gi: number) => `${listId}-g${gi}`;

    const commit = (next: string[]) => {
      if (value === undefined) setInner(next);
      if (multiple) (onChange as ((v: string[]) => void) | undefined)?.(next);
      else (onChange as ((v: string) => void) | undefined)?.(next[0] ?? '');
    };

    const openPanel = () => {
      if (disabled) return;
      setQuery('');
      onSearch?.('');
      setDraft(committed);
      const at = arranged.findIndex((o) => committed.includes(o.value));
      const lead = hasAllRow ? 1 : 0;
      setActive(at >= 0 ? at + lead : hasAllRow ? 0 : firstEnabled(arranged));
      setOpen(true);
    };
    const closePanel = (restoreFocus = false) => {
      setOpen(false);
      if (restoreFocus) triggerRef.current?.focus();
    };
    /* What Select all acts on: every option that can be picked. A disabled one keeps its state. */
    const pickable = all.filter((o) => !o.disabled).map((o) => o.value);
    const allPicked = pickable.length > 0 && pickable.every((v) => shown.includes(v));
    const somePicked = pickable.some((v) => shown.includes(v));
    const pick = (o: SearchSelectOption) => {
      if (o.disabled) return;
      if (multiple && allRow && o.value === allRow.value) {
        const next = allPicked ? shown.filter((v) => !pickable.includes(v)) : [...shown, ...pickable.filter((v) => !shown.includes(v))];
        setAnnounce(allPicked ? (next.length ? `${next.length} selected` : 'None selected') : `All ${next.length} selected`);
        if (confirm) setDraft(next);
        else commit(next);
        return;
      }
      if (multiple && onePerGroup) {
        /* One per group: the pick takes its group's place, in the rows' order, and the panel closes on it. */
        if (!committed.includes(o.value)) {
          const order = (v: string) => arranged.findIndex((x) => x.value === v);
          const next = [...committed.filter((v) => optionOf(v)?.group !== o.group), o.value].sort((a, b) => order(a) - order(b));
          setAnnounce(`Added ${labelOf(o.value)}`);
          commit(next);
        }
        closePanel(true);
        return;
      }
      if (multiple) {
        const next = shown.includes(o.value) ? shown.filter((x) => x !== o.value) : [...shown, o.value];
        if (confirm) setDraft(next);
        else commit([...next]);
      } else {
        commit([o.value]);
        closePanel(true);
      }
    };
    const apply = () => {
      commit([...draft]);
      closePanel(true);
    };

    /* Removing a tag leaves the field as it is (still opened out, if it was) and
       moves focus to the neighbouring ✕, so nobody loses their place. */
    const removeTag = (v: string) => {
      const at = committed.indexOf(v);
      const next = committed.filter((x) => x !== v);
      pendingFocus.current = { tag: next[at] ?? next[at - 1] ?? null };
      setAnnounce(`Removed ${labelOf(v)}, ${next.length} selected`);
      commit(next);
    };
    const setOpenedOut = (next: boolean) => {
      pendingFocus.current = { toggle: true };
      setExpanded(next);
      /* The replacing button appears a layout pass later (or not at all, if nothing wraps
         or everything fits): give it two frames, then hand focus to the trigger instead. */
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (pendingFocus.current && 'toggle' in pendingFocus.current) {
            pendingFocus.current = null;
            triggerRef.current?.focus();
          }
        }),
      );
    };

    const step = (dir: 1 | -1) => {
      let i = activeIndex;
      for (let n = 0; n < list.length; n++) {
        i = (i + dir + list.length) % list.length;
        if (!list[i]?.disabled) return setActive(i);
      }
    };

    /* One key model for the trigger and the search field. In the search field a
       space is a character and Home/End move the caret, so those two defer. */
    const onKeyDown = (e: React.KeyboardEvent, inSearch: boolean) => {
      if (disabled) return;
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          open ? step(1) : openPanel();
          break;
        case 'ArrowUp':
          e.preventDefault();
          open ? step(-1) : openPanel();
          break;
        case 'Home':
        case 'End':
          if (inSearch || !open) break;
          e.preventDefault();
          setActive(e.key === 'Home' ? 0 : list.length - 1);
          break;
        case 'Enter':
        case ' ':
          if (e.key === ' ' && inSearch) break;
          e.preventDefault();
          if (!open) openPanel();
          else if (activeOption) pick(activeOption);
          break;
        case 'Escape':
          if (open) {
            e.preventDefault();
            closePanel(true);
          }
          break;
        case 'Tab':
          /* With Clear all / Apply the panel is a stop on the way: Tab walks on into it, and
             the panel closes when focus leaves the whole control. Without them Tab just leaves. */
          if (!(multiple && confirm) && !collapsibleGroups) closePanel();
          break;
      }
    };

    /* The active row stays in view as the arrows move it, and when the panel opens on a far-down pick. */
    React.useEffect(() => {
      if (open && activeOption) {
        document.getElementById(optionId(activeIndex))?.scrollIntoView({ block: 'nearest' });
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, activeIndex]);

    /* With search, focus moves into it the moment the panel opens. */
    React.useEffect(() => {
      if (open && searchable) searchRef.current?.focus();
    }, [open, searchable]);

    /* Groups from the rows that survive the search; ungrouped lead. */
    const groups: Array<{ name?: string; rows: Array<{ option: SearchSelectOption; index: number }> }> = [];
    shownRows.forEach((option) => {
      let g = groups.find((x) => x.name === option.group);
      if (!g) {
        g = { name: option.group, rows: [] };
        groups.push(g);
      }
      if (!folded(option)) g.rows.push({ option, index: list.indexOf(option) });
    });
    const controlsIds = collapsibleGroups ? groups.map((_, gi) => groupListId(gi)).join(' ') : listId;
    /* A foldable group's rows are their own listbox, named by its heading (see `groupListId`). */
    const wrapRows = (g: { name?: string; rows: unknown[] }, gi: number, nodes: React.ReactNode) =>
      !collapsibleGroups ? (
        nodes
      ) : (
        <div
          role="listbox"
          id={groupListId(gi)}
          aria-labelledby={g.name ? `${listId}-grp-${gi}` : undefined}
          aria-label={g.name ? undefined : ariaLabel}
          aria-multiselectable={multiple || undefined}
          hidden={g.rows.length === 0}
        >
          {nodes}
        </div>
      );
    const toggleGroup = (name: string) =>
      setCollapsedGroups((now) => (now.includes(name) ? now.filter((n) => n !== name) : [...now, name]));
    const ordered = groups;

    const summary =
      committed.length === 0
        ? null
        : committed.length === 1
          ? labelOf(committed[0]!)
          : `${committed.length} selected`;
    const pickedGlyph = !multiple && committed.length === 1 && valueGlyph ? valueGlyph(committed[0]!) : null;
    /* The trigger is named by its label and then its value ("Assignee Amy Lee"), so a screen reader
       hears what was picked. An `aria-label` is named by the trigger itself; a `<label for>` (a Field)
       is found through the button's `labels`, and given an id if it has none. */
    const [labelIds, setLabelIds] = React.useState<string[]>([]);
    const [labelText, setLabelText] = React.useState('');
    React.useLayoutEffect(() => {
      /* The ✕'s name says which field it clears ("Clear Assignee"): from `aria-labelledby`, or the `<label for>`. */
      const named = ariaLabelledBy
        ? ariaLabelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
        : Array.from(triggerRef.current?.labels ?? []).map((label) => label.textContent?.trim() ?? '');
      const text = named.filter(Boolean).join(' ');
      setLabelText((prev) => (prev === text ? prev : text));
      if (ariaLabel || ariaLabelledBy) return;
      const ids = Array.from(triggerRef.current?.labels ?? []).map((label, i) => {
        if (!label.id) label.id = `${listId}-label-${i}`;
        return label.id;
      });
      setLabelIds((prev) => (prev.join(' ') === ids.join(' ') ? prev : ids));
    });
    /* A click on the field's `<label>` focuses it, as it does a native `Select`, and does not open
       the panel: a label passes its click on to the button it names, which would. */
    React.useEffect(() => {
      const labels = Array.from(triggerRef.current?.labels ?? []);
      const onLabelClick = (e: MouseEvent) => {
        e.preventDefault();
        triggerRef.current?.focus();
      };
      labels.forEach((label) => label.addEventListener('click', onLabelClick));
      return () => labels.forEach((label) => label.removeEventListener('click', onLabelClick));
    }, [triggerId]);
    const hasValue = committed.length > 0;
    const nameParts = ariaLabelledBy ? [ariaLabelledBy] : ariaLabel ? [triggerId] : labelIds;
    const triggerName = hasValue && nameParts.length > 0 ? [...nameParts, valueId].join(' ') : ariaLabelledBy;
    const showTags = !!multiple && display === 'tags' && committed.length > 0;
    /* `clearable` with a value: the ✕, then the caret, both after the trigger (the caret moves out of it). */
    const clearShown = !!clearable && !multiple && !disabled && !loading && committed.length > 0;
    const tagsKey = committed.join('\u0000');
    /* Without a search box the trigger is the combobox. */
    const triggerIsCombobox = !searchable;

    /* ---- Tags on one line: measure how many fit, the rest become "+N". ---- */
    const measuring = showTags && !expanded && fit === null;
    const visible = !showTags ? 0 : expanded ? committed.length : Math.min(fit ?? committed.length, committed.length);
    const hiddenCount = measuring ? 0 : committed.length - visible;

    const tagEls = () =>
      Array.from(rowRef.current?.querySelectorAll<HTMLElement>(':scope > [data-select-tag]') ?? []);

    /* Re-measure whenever the picks, the width or the open-out state change. */
    React.useLayoutEffect(() => {
      if (showTags && !expanded) setFit(null);
    }, [tagsKey, tick, expanded, showTags]);
    React.useLayoutEffect(() => {
      if (!showTags || expanded || fit !== null) return;
      const row = rowRef.current;
      if (!row) return;
      const tags = tagEls();
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const plus = toggleRef.current;
      const plusWidth = plus ? plus.offsetWidth : 0;
      /* The "+N" sits in the row after the tags, so the row is the room for both. */
      const roomWithoutPlus = row.clientWidth;
      const widths = tags.map((t) => t.offsetWidth);
      const total = widths.reduce((sum, w, i) => sum + w + (i ? gap : 0), 0);
      if (total <= roomWithoutPlus) {
        setFit(tags.length);
        return;
      }
      const room = roomWithoutPlus - plusWidth - gap;
      let used = 0;
      let count = 0;
      for (let i = 0; i < widths.length; i++) {
        const next = used + widths[i]! + (i ? gap : 0);
        if (next > room) break;
        used = next;
        count = i + 1;
      }
      setFit(Math.max(1, count));
    }, [fit, showTags, expanded]);
    /* Opened out: do the tags wrap? If not, there is nothing to fold back. */
    React.useLayoutEffect(() => {
      if (!showTags || !expanded) {
        setWrapped(false);
        return;
      }
      const tags = tagEls();
      setWrapped(tags.length > 1 && tags.some((t) => t.offsetTop > tags[0]!.offsetTop + 1));
    }, [expanded, tagsKey, tick, showTags]);
    React.useEffect(() => {
      const field = fieldRef.current;
      if (!field || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => setTick((t) => t + 1));
      observer.observe(field);
      return () => observer.disconnect();
    }, []);

    /* ---- The open panel's place on screen. ---- */
    const [spot, setSpot] = React.useState<PanelSpot | null>(null);
    /* Below or above, decided when it opens and kept until it closes. */
    const side = React.useRef<'top' | 'bottom' | null>(null);
    /* Set only when neither side has room for the whole panel: the list's height gives way, and it
       scrolls inside this, so the search box and the panel's edges stay on screen. */
    const [listMax, setListMax] = React.useState<number | undefined>(undefined);
    const placePanel = React.useCallback(() => {
      const field = fieldRef.current;
      const panel = panelRef.current;
      if (!field || !panel) return;
      const rect = field.getBoundingClientRect();
      if (side.current === null) {
        const need = panel.offsetHeight + PANEL_GAP;
        const below = window.innerHeight - rect.bottom - SCREEN_EDGE;
        const above = rect.top - SCREEN_EDGE;
        side.current = below >= need || below >= above ? 'bottom' : 'top';
        const room = side.current === 'bottom' ? below : above;
        const list = listRef.current?.offsetHeight ?? 0;
        setListMax(need > room ? Math.max(room - PANEL_GAP - (panel.offsetHeight - list), 0) : undefined);
      }
      const width = Math.max(panel.offsetWidth, rect.width);
      const left = Math.max(SCREEN_EDGE, Math.min(rect.left, window.innerWidth - SCREEN_EDGE - width));
      const next: PanelSpot =
        side.current === 'bottom'
          ? { top: rect.bottom + PANEL_GAP, left, minWidth: rect.width }
          : { bottom: window.innerHeight - rect.top + PANEL_GAP, left, minWidth: rect.width };
      setSpot((prev) =>
        prev &&
        prev.top === next.top &&
        prev.bottom === next.bottom &&
        prev.left === next.left &&
        prev.minWidth === next.minWidth
          ? prev
          : next,
      );
    }, []);
    /* Measured before the open panel is painted, and kept on the field while anything scrolls or
       resizes (capture: scroll does not bubble). */
    React.useLayoutEffect(() => {
      if (!open) {
        side.current = null;
        setListMax(undefined);
        return;
      }
      placePanel();
      window.addEventListener('scroll', placePanel, true);
      window.addEventListener('resize', placePanel);
      const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(placePanel) : null;
      if (panelRef.current) observer?.observe(panelRef.current);
      if (fieldRef.current) observer?.observe(fieldRef.current);
      return () => {
        window.removeEventListener('scroll', placePanel, true);
        window.removeEventListener('resize', placePanel);
        observer?.disconnect();
      };
    }, [open, placePanel]);

    /* Focus lands somewhere sensible once a removed tag or the toggle is replaced. */
    React.useEffect(() => {
      const pending = pendingFocus.current;
      if (!pending) return;
      if ('toggle' in pending) {
        /* Wait for the replacing button; setOpenedOut hands focus to the trigger if none comes. */
        if (toggleRef.current) {
          pendingFocus.current = null;
          toggleRef.current.focus();
        }
        return;
      }
      pendingFocus.current = null;
      /* Found by the tag's own value, never through a selector: a label can hold any character. */
      const target = pending.tag
        ? tagEls()
            .find((el) => el.dataset.selectTag === pending.tag)
            ?.querySelector<HTMLElement>('button')
        : null;
      (target && target.offsetParent !== null ? target : triggerRef.current)?.focus();
    });

    /* A click anywhere outside folds an opened-out field back. */
    React.useEffect(() => {
      if (!expanded) return;
      const away = (e: MouseEvent) => {
        if (!wrapperRef.current?.contains(e.target as Node)) setExpanded(false);
      };
      document.addEventListener('mousedown', away);
      return () => document.removeEventListener('mousedown', away);
    }, [expanded]);

    const setWrapperRef = (node: HTMLDivElement | null) => {
      wrapperRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
    };

    const disabledTag = disabled ? 'border border-stroke-subtle bg-surface-elevated' : undefined;
    const toggleClass =
      'inline-flex h-6 shrink-0 items-center rounded-sm px-2 text-caption-md-medium outline-none transition-colors ' +
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused';

    return (
      <div
        ref={setWrapperRef}
        aria-busy={loading || undefined}
        className={cn('font-sans', fullWidth ? 'w-full' : 'inline-block min-w-48 max-w-full', className)}
        onBlur={(e) => {
          onBlur?.(e);
          /* Focus left the whole control, not just moved into the panel — or a
             removed tag is about to hand focus on (see pendingFocus). */
          if (pendingFocus.current) return;
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            closePanel();
            setExpanded(false);
          }
        }}
        onKeyDown={(e) => {
          onWrapperKeyDown?.(e);
          /* Escape folds an opened-out field back (an open panel takes Escape first). */
          if (e.key === 'Escape' && open && e.target !== triggerRef.current && e.target !== searchRef.current) {
            e.preventDefault();
            closePanel(true);
          }
          if (e.key === 'Escape' && expanded && !open) {
            e.preventDefault();
            setOpenedOut(false);
          }
        }}
        {...props}
      >
        <div className="relative">
          <div
            ref={fieldRef}
            onClick={(e) => {
              /* Empty space in the field opens the panel, as the trigger does. */
              if (disabled) return;
              if (e.target === e.currentTarget || e.target === rowRef.current) {
                triggerRef.current?.focus();
                open ? closePanel() : openPanel();
              }
            }}
            className={cn(
              inline
                ? 'mx-auto flex h-7 w-max max-w-full items-center rounded-sm border border-transparent px-2 transition-colors hover:bg-surface-brand-subtle'
                : cn(
                    'flex items-center gap-2 rounded-md border bg-surface-elevated py-1 pr-3 pl-3 transition-colors',
                    size === 'sm' ? 'min-h-8' : size === 'compact' ? 'min-h-9' : 'min-h-10',
                  ),
              /* Input's, class for class: the border turns focused with the ring, and an error holds its colour through focus. */
              !inline &&
                (isInvalid
                  ? 'border-accent-critical-outline-border-default'
                  : isWarning
                    ? 'border-accent-warning-outline-border-default'
                    : cn('focus-within:border-stroke-focused', edge === 'neutral' ? 'border-neutral-outline-border-default' : 'border-stroke-strong')),
              'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-stroke-focused',
              disabled && (inline ? 'cursor-not-allowed' : 'cursor-not-allowed border-stroke-subtle bg-surface-neutral-subtle'),
            )}
          >
            {showTags && (
              <div
                id={tagsId}
                ref={rowRef}
                className={cn(
                  'flex min-w-0 flex-1 gap-2',
                  expanded ? 'flex-wrap py-0.5' : 'flex-nowrap overflow-hidden',
                )}
              >
                {committed.map((v, i) => (
                  <Tag
                    key={v}
                    data-select-tag={v}
                    size="sm"
                    tone={rows === 'tag' ? (optionOf(v)?.tone ?? 'neutral') : 'neutral'}
                    onRemove={disabled ? undefined : () => removeTag(v)}
                    className={cn('shrink-0', disabledTag, i >= visible && 'hidden')}
                  >
                    {labelOf(v)}
                  </Tag>
                ))}
                {!expanded && (hiddenCount > 0 || measuring) && (
                  <button
                    ref={(node) => {
                      toggleRef.current = node;
                    }}
                    type="button"
                    aria-expanded={false}
                    aria-controls={tagsId}
                    aria-label={measuring ? undefined : `Show ${hiddenCount} more`}
                    aria-hidden={measuring || undefined}
                    tabIndex={measuring ? -1 : undefined}
                    onClick={() => setOpenedOut(true)}
                    className={cn(
                      toggleClass,
                      'bg-surface-neutral-subtle text-text-secondary hover:bg-surface-neutral-medium',
                      disabledTag,
                      measuring && 'invisible',
                    )}
                  >
                    {`+${measuring ? committed.length : hiddenCount}`}
                  </button>
                )}
                {expanded && wrapped && (
                  <button
                    ref={(node) => {
                      toggleRef.current = node;
                    }}
                    type="button"
                    aria-expanded
                    aria-controls={tagsId}
                    onClick={() => setOpenedOut(false)}
                    className={cn(toggleClass, 'text-text-brand-strong hover:underline')}
                  >
                    Show less
                  </button>
                )}
              </div>
            )}
            <button
              ref={triggerRef}
              id={triggerId}
              type="button"
              role={triggerIsCombobox ? 'combobox' : undefined}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={controlsIds}
              aria-activedescendant={
                triggerIsCombobox && open && activeOption ? optionId(activeIndex) : undefined
              }
              aria-label={ariaLabel}
              aria-labelledby={triggerName}
              aria-invalid={isInvalid || undefined}
              /* A `Field`'s helper or error, then this field's own message: both are heard with the field. */
              aria-describedby={[ariaDescribedBy, error || isWarning ? errorId : undefined].filter(Boolean).join(' ') || undefined}
              disabled={disabled}
              onKeyDown={(e) => onKeyDown(e, false)}
              /* Enter and Space are handled on keydown, which also stops the click the browser
                 would send (Enter on keydown, Space on keyup, so keyup is stopped too). Every
                 click that does arrive is a real one: a mouse, a screen reader's browse mode,
                 voice control, a switch, `element.click()`. */
              onKeyUp={(e) => {
                if (e.key === ' ') e.preventDefault();
              }}
              onClick={() => (open ? closePanel() : openPanel())}
              className={cn(
                'flex items-center justify-between rounded-sm text-left outline-none',
                inline ? 'h-7 gap-1' : cn('gap-2', size === 'sm' ? 'h-5.5' : size === 'compact' ? 'h-6.5' : 'h-7.5'),
                showTags ? 'w-6 shrink-0 justify-end' : 'min-w-12 flex-1',
                summary && !showTags
                  ? inline
                    ? 'text-body-sm-semibold text-text-primary'
                    : cn('text-text-primary', emphasis === 'medium' ? 'text-body-sm-medium' : 'text-body-sm-regular')
                  : 'text-body-sm-regular text-text-subtle',
                size === 'sm' && 'text-caption-md-regular',
                'disabled:cursor-not-allowed disabled:text-text-disabled',
              )}
            >
              {showTags ? (
                /* The tags carry the value; the button still needs a name. */
                <span id={valueId} className="sr-only">{`${committed.length} selected. ${placeholder}`}</span>
              ) : (
                <>
                  {pickedGlyph ??
                    (leadingIcon && <Icon name={leadingIcon} size="sm" aria-hidden="true" className="shrink-0 text-text-subtle" />)}
                  <span id={valueId} className={cn('min-w-0 truncate', (pickedGlyph || leadingIcon) && 'flex-1')}>
                    {summary && valuePrefix && <span aria-hidden="true">{valuePrefix}: </span>}
                    {summary ?? placeholder}
                  </span>
                </>
              )}
              {clearShown ? null : loading ? (
                <Spinner size="sm" decorative className="shrink-0 text-text-tertiary" />
              ) : (
                <Icon
                  name="caret-down"
                  size="sm"
                  aria-hidden="true"
                  className={cn(
                    'shrink-0 transition-transform motion-reduce:transition-none',
                    inline ? 'text-text-brand-medium' : 'text-text-tertiary',
                    open && 'rotate-180',
                  )}
                />
              )}
            </button>
            {clearShown && (
              /* A sibling of the trigger, never inside it: a button may not hold another. Figma's 24 button
                 with a 16 ✕ in `neutral.outline.content`, just before the caret. */
              <button
                type="button"
                aria-label={
                  typeof clearable === 'string'
                    ? clearable
                    : ariaLabel || labelText
                      ? `Clear ${ariaLabel || labelText}`
                      : 'Clear'
                }
                onClick={() => {
                  commit([]);
                  closePanel(true);
                }}
                className={cn(
                  'relative -mr-1 grid size-6 shrink-0 place-items-center rounded-sm outline-none',
                  'text-neutral-outline-content-hover hover:text-neutral-outline-content-pressed',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
                )}
              >
                <Icon name="x" size="sm" aria-hidden="true" />
              </button>
            )}
            {clearShown && (
              /* Drawing only: a click on it reaches the field, which opens the panel. */
              <Icon
                name="caret-down"
                size="sm"
                aria-hidden="true"
                className={cn('pointer-events-none shrink-0 text-text-tertiary transition-transform motion-reduce:transition-none', open && 'rotate-180')}
              />
            )}
          </div>

          <div
            ref={panelRef}
            hidden={!open}
            /* Which side it opened on, for tests. */
            data-side={open ? (spot?.bottom !== undefined ? 'top' : 'bottom') : undefined}
            style={open && spot ? spot : undefined}
            /* A click that lands on nothing must not take focus: the field keeps it and the
               panel stays open. Only the search box is allowed to take it. */
            onMouseDown={(e) => {
              if (!(e.target as HTMLElement).closest('input')) e.preventDefault();
            }}
            /* As wide as its longest row (never narrower than the field, which `spot` sets, never wider
               than 24rem), so a narrow field does not cut its options off. Fixed, from the field's
               place on screen (`spot`), so no `overflow` ancestor clips it. */
            className="fixed z-50 w-max max-w-96 overflow-hidden rounded-md border border-stroke-default bg-surface-elevated p-1 shadow-menu"
          >
            {searchable && (
              <div className="p-2">
                <Input
                  ref={searchRef}
                  type="text"
                  role="combobox"
                  aria-label={searchPlaceholder}
                  aria-expanded={open}
                  aria-controls={controlsIds}
                  aria-autocomplete="list"
                  aria-activedescendant={open && activeOption ? optionId(activeIndex) : undefined}
                  placeholder={searchPlaceholder}
                  value={query}
                  fullWidth
                  leadingIcon={<Icon name="magnifying-glass" size="sm" />}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                    onSearch?.(e.target.value);
                  }}
                  onKeyDown={(e) => onKeyDown(e, true)}
                />
              </div>
            )}
            {panelNotice && (
              <div className="mx-3 mb-1 border-b border-stroke-subtle py-2 text-caption-md-semibold text-text-tertiary">
                {panelNotice}
              </div>
            )}
            {loading && (
              <div role="status" className={cn('px-3 pb-3 text-caption-md-semibold text-text-tertiary', searchable ? 'pt-1' : 'pt-2')}>
                {loadingText}
              </div>
            )}
            {!loading && shownRows.length === 0 && (
              /* Outside the listbox: a listbox may hold only options. */
              <div
                className={cn(
                  'px-3 pb-3 text-caption-md-semibold text-text-tertiary',
                  searchable ? 'pt-1' : 'pt-2',
                )}
              >
                {emptyText}
              </div>
            )}
            <div
              ref={listRef}
              role={collapsibleGroups ? undefined : 'listbox'}
              id={collapsibleGroups ? undefined : listId}
              aria-label={collapsibleGroups ? undefined : ariaLabel}
              aria-labelledby={collapsibleGroups ? undefined : ariaLabelledBy}
              aria-multiselectable={!collapsibleGroups && multiple ? true : undefined}
              hidden={loading || shownRows.length === 0}
              /* With Select all pinned on top, the list is taller by its row, so the rows under it keep
                 the usual `max-h-64` and part of the next one always shows; `scroll-pt` keeps the arrow keys'
                 row from hiding under it. */
              className={cn('overflow-y-auto', allRow ? 'max-h-76 scroll-pt-12' : 'max-h-64')}
              style={listMax !== undefined ? { maxHeight: listMax } : undefined}
              /* Reachable by keyboard when it scrolls, though focus never needs it. */
              tabIndex={-1}
            >
              {allRow && (
                /* Set off from the options by a rule, as Figma's Assign to draws it, and pinned while
                   they scroll, as the search box is (decided 8 Dec 2026). */
                <div
                  role="presentation"
                  className="sticky top-0 z-10 mb-1 border-b border-stroke-subtle bg-surface-elevated pb-1"
                >
                  <div
                    role="option"
                    id={optionId(0)}
                    aria-selected={allPicked}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      pick(allRow);
                    }}
                    onMouseMove={() => setActive(0)}
                    className={rowClass(activeIndex === 0)}
                  >
                    <CheckboxMark checked={allPicked} indeterminate={!allPicked && somePicked} />
                    <span className="min-w-0 flex-1 truncate">{allRow.label}</span>
                  </div>
                </div>
              )}
              {ordered.map((g, gi) => (
                <div
                  key={g.name ?? '__none'}
                  role={collapsibleGroups ? undefined : g.name ? 'group' : 'presentation'}
                  aria-labelledby={!collapsibleGroups && g.name ? `${listId}-grp-${gi}` : undefined}
                >
                  {g.name && !collapsibleGroups && (
                    <div
                      id={`${listId}-grp-${gi}`}
                      className="mx-3 mt-1 border-b border-stroke-subtle py-1.5 text-caption-md-semibold text-text-tertiary"
                    >
                      {renderGroupHeading ? renderGroupHeading(g.name, { collapsed: false }) : g.name}
                    </div>
                  )}
                  {g.name && collapsibleGroups && (
                    <div id={`${listId}-grp-${gi}`} className="mx-3 mt-1 border-b border-stroke-subtle">
                      <button
                        type="button"
                        aria-expanded={!folded({ value: '', label: '', group: g.name })}
                        onClick={() => toggleGroup(g.name!)}
                        className="flex min-h-8 w-full items-center justify-between gap-2 rounded-sm py-1.5 text-left text-caption-md-semibold text-text-tertiary hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused"
                      >
                        <span className="flex items-center gap-2">
                          {renderGroupHeading
                            ? renderGroupHeading(g.name, {
                                collapsed: folded({ value: '', label: '', group: g.name }),
                              })
                            : g.name}
                        </span>
                        <Icon
                          name="caret-up"
                          size="sm"
                          aria-hidden="true"
                          className={cn(
                            'shrink-0 transition-transform motion-reduce:transition-none',
                            folded({ value: '', label: '', group: g.name }) && 'rotate-180',
                          )}
                        />
                      </button>
                    </div>
                  )}
                  {wrapRows(g, gi, g.rows.map(({ option, index }) => {
                    const isSelected = shown.includes(option.value);
                    const isActive = index === activeIndex && !option.disabled;
                    return (
                      <div
                        key={option.value}
                        role="option"
                        id={optionId(index)}
                        aria-selected={isSelected}
                        aria-disabled={option.disabled || undefined}
                        /* mousedown, prevented, so focus never leaves the field. */
                        onMouseDown={(e) => {
                          e.preventDefault();
                          pick(option);
                        }}
                        onMouseMove={() => !option.disabled && setActive(index)}
                        className={cn(
                          rowClass(isActive, option.disabled),
                          /* One per group: no box, the group's pick is the highlighted row. */
                          onePerGroup && isSelected && 'bg-surface-brand-faint text-text-brand-strong',
                        )}
                      >
                        {/* Several picks: a checkbox says so before anyone clicks. The row is the control. */}
                        {multiple && !onePerGroup && <CheckboxMark checked={isSelected} disabled={option.disabled} />}
                        <span className="flex min-w-0 flex-1 items-center gap-1.5">
                          {renderOption
                            ? renderOption(option, { selected: isSelected, active: index === activeIndex })
                            : rowContent(option, rows)}
                        </span>
                        {/* One pick: a trailing check. */}
                        {!multiple && isSelected && (
                          <Icon
                            name="check"
                            size="sm"
                            aria-hidden="true"
                            className="shrink-0 text-text-brand-strong"
                          />
                        )}
                      </div>
                    );
                  }))}
                </div>
              ))}
            </div>
            {multiple && confirm && (
              <div className="-mx-1 -mb-1 mt-1 flex justify-end gap-2 border-t border-stroke-subtle p-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setDraft([])}
                >
                  {clearLabel}
                </Button>
                <Button size="sm" onMouseDown={(e) => e.preventDefault()} onClick={apply}>
                  {applyLabel}
                </Button>
              </div>
            )}
          </div>
        </div>

        {isWarning && (
          <p id={errorId} className="mt-1.5 text-caption-md-medium text-accent-warning-outline-content-default">
            {warning}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            className="mt-1.5 text-caption-md-medium text-accent-critical-outline-content-default"
          >
            {error}
          </p>
        )}
        {/* Removing a tag moves focus on, so say what happened. */}
        <span aria-live="polite" className="sr-only">
          {announce}
        </span>
      </div>
    );
  },
);
SearchSelect.displayName = 'SearchSelect';
