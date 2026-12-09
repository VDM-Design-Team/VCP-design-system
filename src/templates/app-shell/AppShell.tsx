import * as React from 'react';
import { cn } from '../../lib/cn';
import { Footer } from '../../atoms/footer';

/**
 * AppShell — the design system's first template: the whole-screen frame every
 * signed-in page sits in. The rail down the left at full height, the app bar
 * across the top of what remains, the page's title band and body beneath it,
 * and the copyright line at the end.
 *
 * Read off the Figma `Page_Template` (1920 × 1027, 8 Sep 2026):
 *
 *     Page_Template
 *     ├── VCP_SideBar    256 wide, full height
 *     └── Main Section   from x=256
 *         ├── Top_NavBar
 *         └── Content ..................... slot
 *             ├── Page_Title
 *             ├── padded body  32 each side ... slot
 *             └── Footer
 *
 * Both `Content`s are Figma **slots**, so the design already draws this as a
 * shell with a hole in it. That hole is `children`.
 *
 * **A whole page goes in `page`.** The page patterns (`AccountsPage`,
 * `PlanningPage`, `DashboardPage`, `AVPage` and the rest) are the title band
 * and the body together, and each brings its own 32 at the sides. In
 * `children` they would get the body's 32 as well and land 64 in, so `page`
 * places them flush, in place of `header` and `children`:
 * `<AppShell sidebar={…} topBar={…} page={<AccountsPage table={{…}} />} />`.
 *
 * **The rail, the bar and the title band are slots too, and that is the
 * point.** The Claude Design export mirrored twenty of `Sidebar`'s and
 * `TopBar`'s props onto the shell so it could render them itself — one more
 * surface to keep in step every time either pattern changes. Here each piece
 * keeps its own API and the shell owns only the geometry: `sidebar={<Sidebar
 * … />}`, `topBar={<TopBar … />}`, `header={<PageTitle … />}`. The one piece
 * it places itself is `Footer`, because that one has no variants to choose.
 *
 * **Two design questions are open, and the shell takes no side on either.**
 * Whether `AV_Header` and `Page_Title` are one component — either fits the
 * `header` slot, so nothing here changes when that is settled. And whether the
 * top bar is 60 or 64 — the shell adds no height of its own, so that answer
 * lands in `TopBar` alone.
 *
 * **The rail and the bar stay put; the page scrolls.** A Figma frame is
 * static and cannot say this, so it is the one behaviour added beyond the
 * geometry. Pass `className="h-auto overflow-visible"` to hand scrolling back
 * to the document — for a page embedded in something that already scrolls.
 *
 * **The page draws no scrollbar**, as Figma draws none. A visible one (Windows,
 * or a Mac with a mouse) takes 15–17 off the page's width, and the dashboard's
 * filters need that room to stay beside its title at 1440 (8 Dec 2026). The
 * page still scrolls by wheel, trackpad, touch and keyboard.
 *
 * The export's fixed 390-wide detail column is left out on purpose: no page
 * in the pages file draws one. It can be added when one does.
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export interface AppShellProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * The navigation rail — a `Sidebar`. Full height, down the left. Left out, the page has no rail: Figma's notifications page is the top bar and the inbox
   * alone (`NotificationInbox`'s `OnItsPage` story).
   */
  sidebar?: React.ReactNode;
  /** The app bar — a `TopBar`. Across the top of everything right of the rail. */
  topBar: React.ReactNode;
  /**
   * The band that names the page — a `PageTitle` (an Added Value's page
   * uses `size="sm"`, with the status buttons in `actions`). Inside `<main>`, so its `h1` is the page's.
   */
  header?: React.ReactNode;
  /** The page itself. Inset 32 from each side, as the design's body slot is. */
  children?: React.ReactNode;
  /**
   * A whole page pattern (`AccountsPage`, `PlanningPage`, `AVPage`, …): its title band and body
   * together, placed flush because it brings its own 32 at the sides. Use it instead of `header` and
   * `children`; when it is given, those two are not drawn.
   */
  page?: React.ReactNode;
  /**
   * What ends the page. Defaults to the system `Footer`; pass your own to
   * change it, or `null` to leave the page without one.
   */
  footer?: React.ReactNode;
}

export const AppShell = React.forwardRef<HTMLDivElement, AppShellProps>(
  ({ className, sidebar, topBar, header, children, page, footer, ...props }, ref) => (
    /* The viewport, as a row: rail beside everything else. */
    <div
      ref={ref}
      className={cn('flex h-screen overflow-hidden bg-surface-canvas font-sans', className)}
      {...props}
    >
      {sidebar}
      {/* `min-w-0` so a wide table in the body scrolls itself rather than
          pushing the rail off screen. */}
      <div className="flex min-w-0 flex-1 flex-col">
        {topBar}
        {/* The scroll region: title band, body and footer move together under
            a bar that does not. `min-h-0` lets it shrink to what the bar
            leaves, which a flex child will not do on its own. It can take
            focus, so a page of plain text still scrolls from the keyboard —
            a scroll region with nothing focusable inside is otherwise
            unreachable. `group`, not `region`: a landmark here would nest
            `main` and the footer inside it and demote both. `relative` makes it
            the containing block of anything absolutely placed inside the page
            that has no positioned parent of its own, such as `sr-only` text: without
            it, that text is placed against the document, lands below the window
            and makes the whole page scroll, rail and bar included. No scrollbar
            is drawn, so the page is as wide on Windows as on a Mac with
            overlay scrollbars; the focus above is what keeps it scrollable
            without a wheel. */}
        <div
          role="group"
          aria-label="Page"
          tabIndex={0}
          className={cn(
            'relative flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
            'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stroke-focused',
          )}
        >
          <main className="flex min-w-0 flex-1 flex-col">
            {page ?? (
              <>
                {header}
                {/* The design's body slot: 32 each side. No vertical inset — the
                    title band's 16 below and the footer's own band supply it. */}
                <div className="flex-1 px-8">{children}</div>
              </>
            )}
          </main>
          {footer === undefined ? <Footer /> : footer}
        </div>
      </div>
    </div>
  ),
);
AppShell.displayName = 'AppShell';
