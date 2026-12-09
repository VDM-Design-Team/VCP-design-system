import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';
import { Icon } from '../../atoms/icon';

/**
 * AccessDenied — what a page shows in place of itself when it can't be opened: a red lock, **Access Denied**, what was
 * refused ("Domain: Product", "Page: Kanban Board"), then a red-edged box saying why and what to do. Built to Figma's Access
 * Denied, the live site's page redrawn (VCP Pages - Flows: Kanban K14 and K18, and the inactive domain's 12a and 12b,
 * approved 8 Dec 2026).
 *
 * - **It is the page.** It fills the space it is given and sits in the middle of it, so it goes straight in `AppShell`'s
 *   `page` slot, under the app's own sidebar and top bar. Its title is the page's `h1`.
 * - **The words are data.** `subject`, `reason` and `steps` say what happened; the recipes in `recipes.ts` write
 *   the ones the design draws (`inactiveDomainAccess()`), so no page writes them again.
 * - **Go Back is optional.** Give `onBack` and it is drawn. Leave it out when there is nowhere to go back to: a domain
 *   that was switched off refuses every one of its pages, so the way out is the domain menu, not the last page.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface AccessDeniedProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** What was refused, under the title: "Domain: Product", "Page: Kanban Board". */
  subject?: React.ReactNode;
  /** The first line in the box: why it can't be opened. */
  reason: React.ReactNode;
  /** What to do, or what still holds: a bulleted list under the reason. */
  steps?: readonly React.ReactNode[];
  /** Go Back was pressed. Give it and the button is drawn; leave it out and there is none. */
  onBack?: () => void;
  /** Go Back's words. Default "Go Back". */
  backLabel?: string;
  /** The title. Default "Access Denied". */
  title?: React.ReactNode;
  /** The title's heading level. Default `1`: on its own, this is the page. */
  headingLevel?: 1 | 2 | 3;
  /**
   * Put focus on the title when it appears. For a page that was open and is refused on the person's next request: the
   * control they pressed may be gone, so focus moves here rather than drop to the document.
   */
  autoFocus?: boolean;
}

export const AccessDenied = React.forwardRef<HTMLDivElement, AccessDeniedProps>(
  (
    {
      className,
      subject,
      reason,
      steps,
      onBack,
      backLabel = 'Go Back',
      title = 'Access Denied',
      headingLevel = 1,
      autoFocus,
      ...props
    },
    ref,
  ) => {
    const Heading = `h${headingLevel}` as const;
    const heading = React.useRef<HTMLHeadingElement>(null);
    React.useEffect(() => {
      if (autoFocus) heading.current?.focus();
    }, [autoFocus]);

    return (
      <div
        ref={ref}
        /* Fills what the page slot leaves and centres the block in it, as Figma places it. */
        className={cn('flex flex-1 flex-col items-center justify-center px-8 py-16 font-sans', className)}
        {...props}
      >
        {/* 16 between the lock, the title, the box and Go Back; the block is at most 720 wide, so Figma's longest line (623 with its box) stays on one line. */}
        <div className="flex w-full max-w-180 flex-col items-center gap-4 text-center">
          <div
            aria-hidden="true"
            className="grid size-24 shrink-0 place-items-center rounded-full bg-accent-critical-tonal-surface-default text-accent-critical-tonal-content-default"
          >
            <Icon name="lock" size={48} />
          </div>
          <div className="flex flex-col items-center gap-1">
            <Heading
              ref={heading}
              tabIndex={-1}
              className="m-0 text-heading-md-bold text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused"
            >
              {title}
            </Heading>
            {subject && <p className="m-0 text-body-sm-regular text-text-secondary">{subject}</p>}
          </div>
          <div className="flex w-fit max-w-full flex-col gap-2 rounded-md border border-accent-critical-outline-border-default bg-accent-critical-tonal-surface-default px-6 py-5 text-left text-body-sm-regular text-text-primary">
            <p className="m-0">{reason}</p>
            {steps && steps.length > 0 && (
              <ul className="m-0 flex list-none flex-col gap-1 p-0 pl-2">
                {steps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span aria-hidden="true">•</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {onBack && (
            <Button variant="secondary" size="md" iconLeft={<Icon name="arrow-left" size="md" />} onClick={onBack}>
              {backLabel}
            </Button>
          )}
        </div>
      </div>
    );
  },
);
AccessDenied.displayName = 'AccessDenied';
