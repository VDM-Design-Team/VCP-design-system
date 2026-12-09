import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../../atoms/icon';

/**
 * PageTitle — the band under the top bar that says which page you are on: an
 * optional back control, the page's `h1`, an optional subtitle, and a slot on
 * the right for whatever the page can do.
 *
 * Read off the Figma `Page_Template` → `Page_Title` (8 Sep 2026): 75 tall,
 * content inset 32 from each side, 32 above the title and 16 below. The
 * subtitle is a real layer, hidden in the pages that do not use one.
 *
 * **It is the title band of an Added Value's page too (`size="sm"`).** Figma's
 * `Page_Title` has a type, `Viewing AV Page Title`: the back arrow, the AV's
 * reference at 14 regular in `text.primary`, and on the right the status buttons
 * and the ⋮ menu. That is `size="sm"` with those two in `actions`; a page being
 * created or edited is `md` ("Added Value Creation") with no buttons. There is
 * no separate `AVHeader` any more (it was Figma's older `AV_Header`, inset 16 where
 * the pages' `Page_Title` is inset 32): see docs/page-title.md.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface PageTitleProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** The page's name. Rendered as the page's one `h1`. */
  title: React.ReactNode;
  /** A line under the title, 14 regular in `text.tertiary`, right under it, as Figma's `Page_Title` draws it. The design draws it and hides it by default. */
  subtitle?: React.ReactNode;
  /** Where back goes. Renders the arrow as a real link. */
  backHref?: string;
  /** Back as a history action. Renders the arrow as a button. */
  onBack?: () => void;
  /** The back control's accessible name — say where it goes, not "Back". */
  backLabel?: string;
  /** Something that sits beside the title, on its left: a view switch (the dashboard's Cycle / Quarter), a status. */
  beside?: React.ReactNode;
  /** The page's actions, on the right. */
  actions?: React.ReactNode;
  /**
   * The title's size. `md` (default) is 18 semibold in `text.primary`. `sm` is Figma's
   * `Viewing AV Page Title`: 14 regular in `text.primary`, for an Added Value's reference.
   */
  size?: 'sm' | 'md';
}

/* The back control hugs its 20 glyph — no padding either side — in the neutral
   palette, with its states. A `::after` stretches the pointer target to 40
   without moving anything, so the touch minimum still holds. */
const BACK_CONTROL = cn(
  'relative inline-flex shrink-0 rounded-sm after:absolute after:-inset-2.5',
  'text-neutral-outline-content-default transition-colors',
  'hover:text-neutral-outline-content-hover active:text-neutral-outline-content-pressed',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
);

/* The ring the title shows when a closing dialog hands it focus from the keyboard, as the back control's. The title is `w-fit` so the ring hugs its words, not the subtitle under it. */
const TITLE_FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused';

const TITLE_TYPE = {
  /* `text.primary`, as Figma's `Page_Title` draws it (review of #571, 9 Dec 2026; it was `text.secondary` from 6 Oct). */
  md: 'text-body-lg-semibold text-text-primary',
  sm: 'text-body-sm-regular text-text-primary',
} as const;

export const PageTitle = React.forwardRef<HTMLElement, PageTitleProps>(
  ({ className, title, subtitle, backHref, onBack, backLabel = 'Back', beside, actions, size = 'md', ...props }, ref) => (
    /* 32 above, 16 below, 32 each side — the design's own frame. */
    <header
      ref={ref}
      className={cn(
        'flex flex-wrap justify-between px-8 pb-4 pt-8 font-sans',
        /* A one-line title and its actions share a centre line (a 26 line of text beside 36 high controls would sit 5 high); with a subtitle the title block is two lines, and the actions stay at the top. */
        subtitle ? 'items-start' : 'items-center',
        /* No column gap beside a view switch: the actions (a row of padded buttons and selects) already stand clear, and the room goes to the filters. */
        beside ? 'gap-x-0 gap-y-4' : 'gap-4',
        /* The band is the actions' container: they fit themselves to its width, not the screen's (the rail takes some). */
        beside && '@container',
        className,
      )}
      {...props}
    >
      {/* `items-center`: the back control and the title share a centre line —
          Figma's `Back Nav` aligns its counter axis to the centre. */}
      <div className={cn('flex min-w-0 items-center gap-2', beside && 'flex-wrap gap-y-2')}>
        {backHref ? (
          /* A real link — middle-click and open-in-new-tab work, which they
             cannot on a button. Named here, so the glyph stays decorative. */
          <a
            href={backHref}
            aria-label={backLabel}
            className={BACK_CONTROL}
          >
            <Icon name="arrow-left" size="md" aria-hidden="true" />
          </a>
        ) : (
          onBack && (
            <button type="button" aria-label={backLabel} onClick={onBack} className={BACK_CONTROL}>
              <Icon name="arrow-left" size="md" aria-hidden="true" />
            </button>
          )
        )}
        <div className="min-w-0">
          {/* The page's one h1 — TopBar deliberately has none so this can.
              `tabIndex={-1}`: a dialog that opened by itself on page load hands
              focus here when it closes (Modal), without joining the Tab order. */}
          <h1 tabIndex={-1} className={cn('w-fit min-w-0 max-w-full truncate rounded-sm', TITLE_TYPE[size], TITLE_FOCUS)}>{title}</h1>
          {/* Right under the title, in `text.tertiary`, as Figma's `Page_Title` draws its `SubTitle` (decided 9 Dec 2026, in the review of #576; it was `text.secondary`, 4 below). */}
          {subtitle && <p className="truncate text-body-sm-regular text-text-tertiary">{subtitle}</p>}
        </div>
        {beside}
      </div>
      {actions && (
        <div
          className={cn(
            'flex min-w-0 max-w-full shrink-0 flex-wrap items-center justify-end gap-2',
            /* Beside a view switch (the dashboard): when the band is at least 68rem wide (1440 with the rail open), the actions
               take the rest of the line, 16 from the switch, instead of the whole group dropping under the title. They never
               go below their content's minimum, so when even that doesn't fit, the
               group wraps under the title, as it does in a narrower band. */
            beside && '@min-[68rem]:ml-4 @min-[68rem]:min-w-auto @min-[68rem]:flex-1 @min-[68rem]:basis-0',
          )}
        >
          {actions}
        </div>
      )}
    </header>
  ),
);
PageTitle.displayName = 'PageTitle';
