import type { AccessDeniedProps } from './AccessDenied';

/**
 * The words `AccessDenied` says for each reason the design draws, written once. Spread the result into it:
 * `<AccessDenied {...inactiveDomainAccess({ domain: 'Product', otherDomains: true })} />`.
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
