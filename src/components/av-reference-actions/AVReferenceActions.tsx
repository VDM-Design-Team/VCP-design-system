import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon } from '../../atoms/icon';
import { Tooltip } from '../../atoms/tooltip';

/**
 * AVReferenceActions — the glyphs beside an Added Value's reference on its page: the **Passed Product Domain** seal, **Copy link to task**
 * and **View Jira issue counterpart**, in that order, 8 apart. Built to Figma's `Page_Title` (Viewing AV Page Title), with its
 * `Passed_Product_Domain_AV`, `_AV_Copy_Link` and `_AV_Jira_Link` (approved on VCP-design-system#567, 9 Dec 2026). Each shows only when it applies:
 *
 * - **Passed Product Domain** (`productPassed`): a green seal, "Passed Product Domain" in its tooltip. The AV has passed Product. It was the BESA Passed
 *   seal until 10 December 2026; BESA is now Product.
 * - **Copy link to task** (`link`): every AV, every domain. A press copies the link; only once that has worked does the tooltip say "Link
 *   copied" (for `copiedDuration`), and a polite live region says it for everyone who can't see the bubble. If the clipboard refuses, the
 *   live region says "Couldn't copy the link" and nothing claims success.
 * - **View Jira issue counterpart** (`jiraHref`): a real link that opens the AV's Jira issue in a new tab. **Development AVs only, once
 *   they have a Jira issue** (accepting in Development creates it): the page passes `jiraHref` only then.
 *
 * Each glyph is 20, in `text.tertiary` (the seal in the success green), and its pointer target is stretched to the system's 40 without
 * moving anything, as `PageTitle`'s back control. The tooltip is each control's name too, so it is said once (`describe={false}`).
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface AVReferenceActionsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The AV has passed Product: the green seal. */
  productPassed?: boolean;
  /** The AV's link. Give it and Copy link shows; a press copies it. */
  link?: string;
  /** Called after a press, with the link and whether copying worked. */
  onCopyLink?: (link: string, copied: boolean) => void;
  /** How long the tooltip says "Link copied", in ms. Default 2000. */
  copiedDuration?: number;
  /** The AV's Jira issue. Development AVs only, once they have one. Opens in a new tab. */
  jiraHref?: string;
}

/* The glyph hugs its 20 box; a `::after` stretches the pointer target to 40 without moving anything (as `PageTitle`'s back control). */
const GLYPH = cn(
  'relative inline-flex shrink-0 rounded-sm after:absolute after:-inset-2.5',
  'transition-colors',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focused',
);
const QUIET = 'text-text-tertiary hover:text-text-secondary active:text-text-primary';

export const AVReferenceActions = React.forwardRef<HTMLDivElement, AVReferenceActionsProps>(
  ({ className, productPassed = false, link, onCopyLink, copiedDuration = 2000, jiraHref, ...props }, ref) => {
    const [copy, setCopy] = React.useState<'idle' | 'copied' | 'failed'>('idle');
    const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
    React.useEffect(() => () => clearTimeout(timer.current), []);

    const copyLink = async () => {
      if (link === undefined) return;
      let copied = true;
      try {
        await navigator.clipboard.writeText(link);
      } catch {
        copied = false;
      }
      setCopy(copied ? 'copied' : 'failed');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopy('idle'), copiedDuration);
      onCopyLink?.(link, copied);
    };

    if (!productPassed && link === undefined && !jiraHref) return null;
    return (
      <div ref={ref} className={cn('flex items-center gap-2', className)} {...props}>
        {productPassed && (
          /* The seal's green is the table's (`AVTable`): the green of the toast and banner glyphs, a known exception under 3:1 (17 Nov 2026). */
          <Tooltip content="Passed Product Domain" placement="top" describe={false}>
            <button type="button" aria-label="Passed Product Domain" className={cn(GLYPH, 'text-accent-success-outline-border-default')}>
              <Icon name="seal-check" size="md" aria-hidden="true" />
            </button>
          </Tooltip>
        )}
        {link !== undefined && (
          <Tooltip content={copy === 'copied' ? 'Link copied' : 'Copy link to task'} placement="top" describe={false}>
            <button type="button" aria-label="Copy link to task" onClick={copyLink} className={cn(GLYPH, QUIET)}>
              <Icon name="link" size="md" aria-hidden="true" />
            </button>
          </Tooltip>
        )}
        {jiraHref && (
          <Tooltip content="View Jira issue counterpart" placement="top" describe={false}>
            <a
              href={jiraHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View Jira issue counterpart (opens in a new tab)"
              className={cn(GLYPH, QUIET)}
            >
              <Icon name="arrow-square-out" size="md" aria-hidden="true" />
            </a>
          </Tooltip>
        )}
        <span role="status" className="sr-only">
          {copy === 'copied' ? 'Link copied' : copy === 'failed' ? 'Couldn’t copy the link' : ''}
        </span>
      </div>
    );
  },
);
AVReferenceActions.displayName = 'AVReferenceActions';
