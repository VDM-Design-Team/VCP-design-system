import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';
import { Icon } from '../../atoms/icon';
import { EmptyState } from '../empty-state';

/**
 * PageOff — what a page shows in place of itself when its module is off for the domain: a Prohibit tile, "The Dashboard
 * is off", and why. Nobody is refused and nothing is lost: the domain turned the module off, and turning it on brings the
 * page back as it was. Kanban K17 and K20 first, then any page (Domain settings 13b, decided 9 Dec 2026).
 *
 * - **It is the page.** It fills the space it is given and sits in the middle of it, so it goes straight in `AppShell`'s
 *   `page` slot. Its title is the page's `h1`; there is no page title or filters above it.
 * - **The words are written here, once.** Give the page, the domain and, when the page needs a module that isn't its own,
 *   that module ("Cycles" for the Kanban Board).
 * - **A Super Admin gets the way back.** Give `onOpenDomainSettings` only to someone who can turn the module on: the words
 *   then say how, and Open Domain settings is drawn (K20). Everyone else is told to ask a Super Admin (K17, 13b).
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class. ds-lint-ignore
 */
export interface PageOffProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** The page, as the sidebar names it: "Dashboard", "Kanban Board". The title is "The Dashboard is off". */
  page: string;
  /** The domain it is off in: "Product". */
  domain: string;
  /**
   * The module that is off, when the page needs one that isn't its own: "Cycles" for the Kanban Board. Leave it out when
   * the page is the module (the Dashboard).
   */
  module?: string;
  /** What the page is called after the title, with `module`: "board" reads "and the board needs it". Default `page`. */
  noun?: string;
  /** Open Domain settings was pressed. Give it to a Super Admin only: the words say how to turn it on, and the button is drawn. */
  onOpenDomainSettings?: () => void;
}

/* The words for each case, written once. A Super Admin is told how to turn it on; everyone else, that nothing changed
   and whom to ask. */
const describe = ({ page, domain, module, noun = page, superAdmin }: Omit<PageOffProps, 'onOpenDomainSettings'> & { superAdmin: boolean }) => {
  if (module) {
    const why = `${module} is turned off for ${domain}, and the ${noun} needs it.`;
    return superAdmin
      ? `${why} Turn ${module} on in ${domain}’s Domain settings to bring the ${noun} back as it was.`
      : `${why} Your added values haven’t changed. Ask a Super Admin if it should be on.`;
  }
  const why = `It’s turned off for ${domain}.`;
  return superAdmin
    ? `${why} Turn it on in ${domain}’s Domain settings to bring it back as it was.`
    : `${why} Your added values haven’t changed. Ask a Super Admin if it should be on.`;
};

export const PageOff = React.forwardRef<HTMLDivElement, PageOffProps>(
  ({ className, page, domain, module, noun, onOpenDomainSettings, ...props }, ref) => (
    <div
      ref={ref}
      /* Fills what the page slot leaves and centres the state in it, as K17 and 13b place it. */
      className={cn('flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center p-6 font-sans', className)}
      {...props}
    >
      <EmptyState
        headingLevel={1}
        icon={<Icon name="prohibit" size="lg" />}
        title={`The ${page} is off`}
        description={describe({ page, domain, module, noun, superAdmin: !!onOpenDomainSettings })}
        action={
          onOpenDomainSettings ? (
            <Button variant="secondary" onClick={onOpenDomainSettings}>
              Open Domain settings
            </Button>
          ) : undefined
        }
      />
    </div>
  ),
);
PageOff.displayName = 'PageOff';
