import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';
import { IconButton } from '../../atoms/icon-button';
import { Modal } from '../../components/modal';

/**
 * ViewCyclesModal — the View Cycles selector the Planning page's **View Cycles** button opens: a year of months, each
 * listing its cycles beside their weeks, to pick which cycles Planning shows. Built to Figma's `View_Cycles_Modal`
 * (`9234:4276`), `_View_Cycles_Month` and `_View_Cycles_Cycle` on the Planning Page, approved on VCP-design-system#572
 * (9 December 2026): the live app follows this design, not the other way round.
 *
 * - **Pick as many cycles as you like.** A cycle is one button (`aria-pressed`): its name beside its week rows. A cycle
 *   that spans two months shows in both, and picking either part picks both.
 * - **The look is the date picker's**: Monday-first weekdays, `DatePicker`'s day type and colours, a picked cycle as its
 *   range (brand at either end, a light brand band between), and the neighbouring months' days greyed.
 * - **The cycle running today is marked "Now"**, and is picked when it opens unless the page passes `selected`.
 * - **The arrows change the year.** Picks in other years are kept. The arrows stop at the first and last year that has a cycle.
 * - **Refresh** (`onRefresh`, the arrows beside Clear) asks the page to reload the cycles shown; `refreshing` spins it.
 * - **Clear** empties the picks in the selector only. Nothing changes on the page until **Apply**, which hands the picked
 *   ids to `onApply`, in date order. **Apply works with nothing picked**: the page then shows its "No cycle selected" state.
 * - **Cancel or ✕** closes without changing anything. It owns the picks while open and starts again each time it opens.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface ViewCyclesCycle {
  /** What `selected` and `onApply` carry. */
  value: string;
  /** "C47". */
  code: string;
  /** ISO first day. Cycles start on a Monday. */
  start: string;
  /** ISO last day. */
  end: string;
}

export interface ViewCyclesModalProps {
  open: boolean;
  onClose: () => void;
  /** Every cycle the selector can show, in any order, across any years. The same shape `MoveAVToCycleModal` takes. */
  cycles: readonly ViewCyclesCycle[];
  /** The cycles Planning shows now, picked when it opens. Leave it out and the cycle running today is picked. */
  selected?: readonly string[];
  /** Apply: the picked cycles' `value`s, in date order — `[]` when nothing is picked. Closing afterwards is the page's. */
  onApply: (selected: string[]) => void;
  /** Reload the cycles shown (the Refresh button). Leave it out and there is no Refresh. */
  onRefresh?: () => void;
  /** The reload is in flight: Refresh spins. */
  refreshing?: boolean;
  /** ISO. Which cycle is "Now" and which year opens. Defaults to the real today. */
  today?: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = Array.from({ length: 12 }, (_, m) => new Date(2000, m, 1).toLocaleString('en', { month: 'long' }));

/* ISO in LOCAL time, as DatePicker does — toISOString() shifts dates east of UTC. */
const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y!, m! - 1, d);
};
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
const longDate = (iso: string) =>
  parseIso(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused';

/** One cycle's part of one month: the weeks with a day of both. Empty when the cycle has no day in the month. */
function weeksIn(cycle: ViewCyclesCycle, year: number, month: number): Date[][] {
  const weeks: Date[][] = [];
  const last = parseIso(cycle.end);
  for (let monday = mondayOf(parseIso(cycle.start)); monday <= last; monday = addDays(monday, 7)) {
    const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    const touches = week.some(
      (d) => d.getFullYear() === year && d.getMonth() === month && toIso(d) >= cycle.start && toIso(d) <= cycle.end,
    );
    if (touches) weeks.push(week);
  }
  return weeks;
}

/** One cycle in a month: its name beside its weeks, the whole card one toggle. */
function CycleCard({
  cycle,
  weeks,
  year,
  month,
  picked,
  current,
  today,
  onToggle,
}: {
  cycle: ViewCyclesCycle;
  weeks: Date[][];
  year: number;
  month: number;
  picked: boolean;
  current: boolean;
  today: string;
  onToggle: () => void;
}) {
  const inCycle = (iso: string) => iso >= cycle.start && iso <= cycle.end;
  const inMonth = (d: Date) => d.getFullYear() === year && d.getMonth() === month;
  /* The band runs over this month's days of the cycle; its ends are rounded, as a date picker range's are. */
  const shown = weeks.flat().filter((d) => inMonth(d) && inCycle(toIso(d)));
  const first = shown[0] ? toIso(shown[0]) : '';
  const last = shown.length ? toIso(shown[shown.length - 1]!) : '';
  return (
    <button
      type="button"
      aria-pressed={picked}
      aria-label={`${cycle.code}, ${longDate(cycle.start)} to ${longDate(cycle.end)}${current ? ', current cycle' : ''}`}
      onClick={onToggle}
      className={cn(
        'flex cursor-pointer items-stretch gap-1 rounded-lg border bg-surface-elevated p-1 text-left transition-colors',
        picked ? 'border-stroke-brand-strong' : 'border-stroke-subtle hover:bg-surface-neutral-subtle',
        FOCUS_RING,
      )}
    >
      {/* The name, and "Now" under the cycle running today. Picked, the column fills with the brand colour. */}
      <span
        aria-hidden="true"
        className={cn(
          'flex w-11 shrink-0 flex-col items-center justify-center rounded-md',
          picked && 'bg-surface-brand-strong',
        )}
      >
        <span className={cn('text-label-sm-semibold', picked ? 'text-text-inverted-primary' : 'text-text-secondary')}>
          {cycle.code}
        </span>
        {current && (
          <span className={cn('text-caption-sm-semibold', picked ? 'text-text-inverted-primary' : 'text-text-brand-strong')}>
            Now
          </span>
        )}
      </span>
      {/* The weeks: the date picker's day row, seven 36 columns (252), rows 4 apart. */}
      <span aria-hidden="true" className="flex flex-col gap-1">
        {weeks.map((week) => (
          <span key={toIso(week[0]!)} className="grid w-63 grid-cols-7">
            {week.map((day) => {
              const iso = toIso(day);
              const lit = inMonth(day) && inCycle(iso);
              const isFirst = iso === first;
              const isLast = iso === last;
              return (
                <span
                  key={iso}
                  className={cn(
                    'grid h-8 place-items-center text-label-sm-regular',
                    !lit
                      ? /* The neighbouring months' days: DatePicker's grey (text.subtle, the lightest that still reads). */
                        'text-text-subtle'
                      : picked && (isFirst || isLast)
                        ? cn(
                            'bg-surface-brand-strong text-label-sm-semibold text-text-inverted-primary',
                            isFirst && isLast ? 'rounded-md' : isFirst ? 'rounded-l-md' : 'rounded-r-md',
                          )
                        : picked
                          ? 'bg-surface-brand-faint text-label-sm-medium text-text-primary'
                          : iso === today
                            ? 'text-label-sm-semibold text-text-primary'
                            : 'text-text-secondary',
                  )}
                >
                  {day.getDate()}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </button>
  );
}

export function ViewCyclesModal({
  open,
  onClose,
  cycles,
  selected,
  onApply,
  onRefresh,
  refreshing,
  today: todayProp,
}: ViewCyclesModalProps) {
  const today = todayProp ?? toIso(new Date());
  const current = cycles.find((c) => today >= c.start && today <= c.end);
  const [picks, setPicks] = React.useState<string[]>([]);
  const [year, setYear] = React.useState(() => parseIso(today).getFullYear());

  /* Each time it opens: the page's picks (or the cycle running today), and today's year. */
  React.useEffect(() => {
    if (!open) return;
    setPicks(selected ? [...selected] : current ? [current.value] : []);
    setYear(parseIso(today).getFullYear());
    /* On open only. */
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  /* The years that have a cycle: the arrows stop at either end. */
  const years = cycles.flatMap((c) => [parseIso(c.start).getFullYear(), parseIso(c.end).getFullYear()]);
  const firstYear = years.length ? Math.min(...years) : year;
  const lastYear = years.length ? Math.max(...years) : year;
  const sorted = [...cycles].sort((a, b) => a.start.localeCompare(b.start));

  const toggle = (value: string) =>
    setPicks((now) => (now.includes(value) ? now.filter((v) => v !== value) : [...now, value]));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="View Cycles"
      size="2xl"
      bodyClassName="px-0"
      actions={{
        confirm: {
          label: 'Apply',
          onClick: () => onApply(sorted.filter((c) => picks.includes(c.value)).map((c) => c.value)),
        },
      }}
    >
      {/* The toolbar: the year in the middle, Refresh and Clear on the right — Figma's three-column row. */}
      <div className="flex items-center gap-4 px-6 py-4">
        <span className="flex-1" />
        <div className="flex items-center gap-6">
          <IconButton
            variant="tertiary"
            size="sm"
            icon="caret-left"
            label="Previous year"
            disabled={year <= firstYear}
            onClick={() => setYear(year - 1)}
          />
          {/* Announces the change without taking focus from the arrows. */}
          <span aria-live="polite" className="min-w-12 text-center text-label-sm-semibold text-text-primary">
            {year}
          </span>
          <IconButton
            variant="tertiary"
            size="sm"
            icon="caret-right"
            label="Next year"
            disabled={year >= lastYear}
            onClick={() => setYear(year + 1)}
          />
        </div>
        <div className="flex flex-1 items-center justify-end gap-2">
          {onRefresh && (
            <IconButton
              variant="tertiary"
              size="sm"
              icon="arrows-clockwise"
              label="Refresh cycles"
              loading={refreshing}
              onClick={onRefresh}
            />
          )}
          <Button variant="tertiary" size="sm" type="button" onClick={() => setPicks([])}>
            Clear
          </Button>
        </div>
      </div>

      {/* The twelve months, 310 wide each: four to a row at full width, fewer on a narrower screen. */}
      <div className="flex flex-wrap justify-center gap-6 px-6 pb-6">
        {MONTHS.map((name, month) => {
          const parts = sorted
            .map((cycle) => ({ cycle, weeks: weeksIn(cycle, year, month) }))
            .filter((p) => p.weeks.length > 0);
          const headingId = `view-cycles-${year}-${month}`;
          return (
            <div key={name} role="group" aria-labelledby={headingId} className="flex w-77.5 flex-col gap-2">
              <h3 id={headingId} className="m-0 text-center text-body-md-bold text-text-primary">
                {name}
                <span className="sr-only"> {year}</span>
              </h3>
              <div aria-hidden="true" className="flex gap-1 px-1">
                <span className="w-11 text-center text-caption-md-semibold text-text-tertiary">Cycle</span>
                <span className="grid w-63 grid-cols-7">
                  {WEEKDAYS.map((d) => (
                    <span key={d} className="text-center text-caption-md-semibold text-text-tertiary">
                      {d}
                    </span>
                  ))}
                </span>
              </div>
              {parts.length ? (
                <div className="flex flex-col gap-1">
                  {parts.map(({ cycle, weeks }) => (
                    <CycleCard
                      key={cycle.value}
                      cycle={cycle}
                      weeks={weeks}
                      year={year}
                      month={month}
                      picked={picks.includes(cycle.value)}
                      current={cycle.value === current?.value}
                      today={today}
                      onToggle={() => toggle(cycle.value)}
                    />
                  ))}
                </div>
              ) : (
                <p className="m-0 py-4 text-center text-body-sm-regular text-text-tertiary">No cycles</p>
              )}
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
ViewCyclesModal.displayName = 'ViewCyclesModal';
