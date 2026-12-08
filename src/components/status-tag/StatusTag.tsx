import * as React from 'react';
import { cn } from '../../lib/cn';
import { Tag, type TagProps } from '../../atoms/tag';

/**
 * StatusTag — an Added Value's status, worn as a tag: a `Tag` carrying
 * VCP's status vocabulary and the status → treatment mapping that
 * docs/tag.md promised would live in exactly one place — this one.
 *
 * **The vocabulary is open, and deliberately so.** An AV's flow is a fixed
 * spine with a per-domain middle: the flow board's `Custom Statuses` section
 * sits between `Accepted` and `Completed` and holds one chain per domain.
 * Two domains are defined today — Product has one step, Development has five —
 * and a domain can add steps and rename them, so those names are data and
 * cannot be enumerated here (issue #68). More domains may follow; nothing
 * here counts them.
 *
 * So this component knows two kinds of status:
 *
 * - **Spine statuses** — the ten in `AVStatus`. Fixed, shared by every
 *   domain, and the application branches on them. Each keeps its own
 *   treatment, measured off the Figma `Status_Tag_General` set, and a typo in
 *   one is still a compile error.
 * - **Domain steps** — anything a domain defines. Passed as `custom`, and
 *   they all wear one treatment (design's call, 7 Sep 2026): the blue tonal
 *   that `In Progress` used to carry alone.
 *
 * ```tsx
 * <StatusTag status="Draft" />          // spine — its own tone
 * <StatusTag custom={step.label} />     // domain — the shared tone
 * ```
 *
 * The two props are mutually exclusive by type, so a domain label can never
 * silently take a spine treatment, and a misspelled spine status can never
 * silently fall through to the custom one.
 *
 * **What this used to be.** Until 7 September `AVStatus` held seventeen
 * values, six of which were domain steps — `For Review`, `For QA`, `In QA`,
 * `Ready for Deploy`, `Confirmed Prod`, `Design Review`. They carried three
 * different tones between them (gates warning, work info, verified success).
 * Those six are gone from the union and all render the one custom treatment
 * now; see CHANGELOG.md for the migration.
 *
 * The three sets in the Figma library are the model, one for one:
 * `Status_Tag_General` is `AVStatus`, and `Status_Tag_Design_Only` and
 * `Status_Tag_Development_Only` are those domains' chains.
 *
 * **`Review` has two treatments**, and they are the two Review tags the
 * library draws. Tonal is the label style — what everyone else sees. Filled is
 * the button style, for the reviewer: the AV's initiator, or an admin of its
 * domain (decided 27 Nov 2026). Pass `actionable` for the second. The status is
 * the same either way; only who is looking changes. Add `onClick` and the
 * filled tag is a real button: in the AV table it opens the handoff review.
 *
 * (The library names its second Review tag `Review No Action`. There is no
 * such state — confirmed 7 Sep 2026 — and the variant is being renamed.)
 *
 * There is no dot: the Figma tag is text on a fill, and text is what
 * distinguishes two statuses that share a colour.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type AVStatus =
  | 'Draft'
  | 'Initiated'
  | 'Pending'
  | 'Accepted'
  | 'In Progress'
  | 'Review'
  | 'Completed'
  | 'Rejected'
  | 'Reopened'
  | 'Backlog';

/**
 * Every spine status, in lifecycle order. For pickers, legends, and tests.
 * Domain steps are not here and cannot be — they live in the domain's own
 * configuration, which this repo does not own.
 */
/** The Status column's header tooltip: Figma's copy, with "Added Value" for Figma's "task" (decided 17 November 2026). Pass it as a `ColumnHint`'s `text`. */
export const STATUS_COLUMN_HINT = 'Reflects the current stage of the Added Value (e.g., in progress, completed).';

export const AV_STATUSES: readonly AVStatus[] = [
  'Draft',
  'Initiated',
  'Pending',
  'Accepted',
  'In Progress',
  'Review',
  'Completed',
  'Rejected',
  'Reopened',
  'Backlog',
];

type Treatment = {
  tone: NonNullable<TagProps['tone']>;
  variant?: NonNullable<TagProps['variant']>;
};

/* THE mapping — every row measured off the Figma `Status_Tag_General` set.
   If you are writing `tone={status === 'Rejected' ? …}` at a call site, the
   line you want is already here. */
const STATUS_TREATMENT: Record<AVStatus, Treatment> = {
  Draft: { tone: 'neutral' },
  Backlog: { tone: 'neutral' },
  Pending: { tone: 'warning' },
  Initiated: { tone: 'warning' },
  Accepted: { tone: 'info' },
  'In Progress': { tone: 'info' },
  Reopened: { tone: 'info' },
  Completed: { tone: 'success' },
  Rejected: { tone: 'critical' },
  /* Tonal is Review's label style — what a viewer who cannot act on it sees.
     The filled treatment lives in ACTIONABLE_TREATMENT below. */
  Review: { tone: 'info' },
};

/**
 * Some statuses are drawn twice: once as a label, once in the design's solid
 * "button style" for the viewer who can actually act on them. `Review` is the
 * one the design draws today — a tag for a user, a call to act for an admin or
 * the AV's initiator.
 *
 * A status with no row here ignores `actionable` and keeps its one treatment,
 * rather than inventing a filled variant the design has never drawn. When
 * design draws another, it gets a row.
 */
const ACTIONABLE_TREATMENT: Partial<Record<AVStatus, Treatment & { press: string }>> = {
  Review: {
    tone: 'info',
    variant: 'filled',
    /* Hover and pressed, when it is a button: the filled info surface's own steps. */
    press: 'group-hover/status:bg-accent-info-filled-surface-hover group-active/status:bg-accent-info-filled-surface-pressed',
  },
};

/**
 * Every domain step wears this, whatever the domain calls it and whatever
 * phase it represents. Design's call (7 Sep 2026), and the reasoning holds:
 * this component knows nothing about a step it did not define, so asserting
 * "this one is a warning" would be claiming a meaning it cannot have.
 *
 * The blue tonal is `accent.info.tonal` — blue-100 on blue-700, 5.60:1, the
 * treatment `In Progress` carried when it was still spine vocabulary.
 */
const CUSTOM_TREATMENT: Treatment = { tone: 'info' };

type StatusTagBase = Omit<
  TagProps,
  'tone' | 'variant' | 'icon' | 'trailingIcon' | 'children' | 'status' | 'onClick'
> & {
  /**
   * The viewer can act on this status, so draw the design's button style.
   * Today only `Review` differs; every other status ignores it rather than
   * inventing a treatment the design has not drawn.
   */
  actionable?: boolean;
  /**
   * With `actionable`, on a status that has a button style (`Review`), the tag
   * is a real `<button>` and this is its press. On any other tag it is ignored:
   * a label is never clickable.
   */
  onClick?: () => void;
  /**
   * The button's name, when the tag is one. Defaults to the status. In a list,
   * name it for its AV ("Review Audit every empty state"), so a column of them
   * is not a column of identical "Review" buttons.
   */
  actionLabel?: string;
};

export type StatusTagProps = StatusTagBase &
  (
    | {
        /** A spine status. Typo-checked; each has its own treatment. */
        status: AVStatus;
        custom?: never;
      }
    | {
        /**
         * A domain-defined step, by whatever name the domain gives it. Comes
         * from data, so it is a plain string — and every one of them wears
         * the same treatment.
         */
        custom: string;
        status?: never;
      }
  );

export const StatusTag = React.forwardRef<HTMLSpanElement, StatusTagProps>(
  ({ status, custom, actionable, onClick, actionLabel, className, ...props }, ref) => {
    const label = status ?? custom ?? '';
    const action = status && actionable ? ACTIONABLE_TREATMENT[status] : undefined;
    const { tone, variant } = action ?? (status ? STATUS_TREATMENT[status] : CUSTOM_TREATMENT);
    if (action && onClick) {
      return (
        /* The button is the hit area: 40 high (`py-2`), given back with `-my-2` so the row does not grow. The tag inside is what you see. */
        <button
          type="button"
          onClick={onClick}
          aria-label={actionLabel && actionLabel !== label ? actionLabel : undefined}
          className="group/status -my-2 inline-flex py-2 outline-none"
        >
          {/* The focus ring goes round the tag you see, not the taller hit area. */}
          <Tag
            ref={ref}
            tone={tone}
            variant={variant}
            className={cn(
              'cursor-pointer transition-colors group-focus-visible/status:outline-2 group-focus-visible/status:outline-offset-2 group-focus-visible/status:outline-stroke-focused',
              action.press,
              className,
            )}
            {...props}
          >
            {label}
          </Tag>
        </button>
      );
    }
    return (
      <Tag ref={ref} tone={tone} variant={variant} className={className} {...props}>
        {label}
      </Tag>
    );
  },
);
StatusTag.displayName = 'StatusTag';
