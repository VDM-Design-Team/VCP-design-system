import * as React from 'react';
import type { AccessDeniedProps } from './AccessDenied';

/**
 * The words `AccessDenied` says for each reason the design draws, written once. Spread the result into it:
 * `<AccessDenied {...inactiveDomainAccess({ domain: 'Product', otherDomains: true })} />`, or
 * `<AccessDenied {...noPageAccess({ page: 'Task Log Trail', domain: 'Product' })} onBack={goBack} />`.
 */
export type AccessDeniedCopy = Pick<AccessDeniedProps, 'subject' | 'reason' | 'steps'>;

export interface InactiveDomainAccessOptions {
  /** The domain that was switched off: "Product". */
  domain: string;
  /** Whether the person has other domains to switch to. With none, the box says it is their only one. */
  otherDomains: boolean;
}

/**
 * A domain was deactivated, and the person's next request in it is refused (decided 8 Dec 2026; Figma 12a and 12b). Every
 * page in the domain refuses, so there is no Go Back: someone with other domains picks one in the domain menu, and someone
 * whose only domain it is waits for a Super Admin.
 */
export const inactiveDomainAccess = ({ domain, otherDomains }: InactiveDomainAccessOptions): AccessDeniedCopy => {
  const kept = `Your AVs in ${domain} are kept. They come back when a SUPER ADMIN activates it.`;
  return {
    subject: `Domain: ${domain}`,
    reason: `${domain} is inactive, so its pages can’t be opened right now.`,
    steps: otherDomains
      ? ['Choose another of your domains in the domain menu.', kept]
      : [kept, `${domain} is your only domain. Contact a SUPER ADMIN if you need it sooner.`],
  };
};

export interface NoPageAccessOptions {
  /** The page that was refused, as the sidebar names it: "Task Log Trail", "Gantt Chart". */
  page: string;
  /** The domain it was refused in: "Product". */
  domain: string;
}

/**
 * Page access doesn't give the person this page, and they arrived anyway, by a saved link or a tab left open (Kanban
 * K18; Domain settings 13a and 13c, decided 9 Dec 2026). The rest of the domain still opens, so pass `onBack` too: Go
 * Back is drawn. The page, the domain and SUPER ADMIN are bold, as Figma draws them.
 */
export const noPageAccess = ({ page, domain }: NoPageAccessOptions): AccessDeniedCopy => ({
  subject: `Page: ${page}`,
  reason: 'You don’t have permission to view this page. To access it, you need:',
  steps: [
    <>
      Access to the <strong>{page}</strong> page in the <strong>{domain} Domain</strong>.
    </>,
    <>
      Please contact a <strong>SUPER ADMIN</strong> for page access.
    </>,
  ],
});
