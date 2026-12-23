import type { BannerProps } from '../../components/banner';

/**
 * The notices an Added Value page carries, written once: two for an AV that has been turned down (`banner`), and one for a page in a
 * domain that was deactivated (`inactiveDomainBanner`, the page's `notice`, at the end of this file). Figma draws the first two as the page's `Banner` at the top of the left column:
 * a **critical** one with the reason under it, and a **warning** one with the feedback under it. When the AV was handled in another domain (an Added Value
 * initiated across domains) the headline names it. Pass the result to `AVPage`'s `banner`.
 *
 * **The headlines are ours, not Figma's** (decided 17 November 2026). Figma writes "This Task was rejected" and "Remarks" / "Remarks from Development Domain".
 * Here both say what happened and call it an Added Value, as the dialogs and toasts do: "This Added Value was rejected" and "This Added Value was moved to the
 * backlog", each with "in Development Domain" when another domain did it.
 *
 * `live: 'off'`: a banner on a page is read in document order, and a live region would only announce it a second time as the page loads.
 */
export interface AVBannerOptions {
  /** The reason, or the feedback, as the person who turned it down wrote it. */
  message: React.ReactNode;
  /** The domain that did it, when it is not this page's own ("Development"). */
  domain?: string;
}

/** The Added Value was rejected: a critical banner, "This Added Value was rejected" and the reason. */
export const rejectedBanner = ({ message, domain }: AVBannerOptions): BannerProps => ({
  tone: 'critical',
  title: domain ? `This Added Value was rejected in ${domain} Domain` : 'This Added Value was rejected',
  children: message,
  live: 'off',
});

/** The Added Value was sent back to the backlog: a warning banner, "This Added Value was moved to the backlog" and the feedback. */
export const backloggedBanner = ({ message, domain }: AVBannerOptions): BannerProps => ({
  tone: 'warning',
  title: domain ? `This Added Value was moved to the backlog in ${domain} Domain` : 'This Added Value was moved to the backlog',
  children: message,
  live: 'off',
});

export interface InactiveDomainBannerOptions {
  /** The domain that was deactivated: "Product". */
  domain: string;
}

/**
 * The domain was deactivated, and a Super Admin is looking at it (decided 8 Dec 2026, Figma 12c): an info banner, "Product is
 * inactive", saying they can look but not work. Pass it to `AVPage`'s `notice`; any other page in the domain shows the same
 * banner under its title. **Nothing can be done there until it is active again**, so the page passes no status buttons, no ⋮
 * menu and read-only comments, and the top bar's Create Added Value is disabled.
 */
export const inactiveDomainBanner = ({ domain }: InactiveDomainBannerOptions): BannerProps => ({
  tone: 'info',
  title: `${domain} is inactive`,
  children: 'Activate it to work here. Until then you can look at its pages and AVs, but nothing can be created, accepted, handed off or edited.',
  live: 'off',
});

export interface DeletedBannerOptions {
  /** **Restore** was pressed. Pass it for whoever can restore (an Admin, or a Project Manager with the Delete right); without it the banner has
   * no button and says how to get the AV back. */
  onRestore?: () => void;
}

/**
 * The Added Value was deleted (AV VCP-14510, decided 23 Dec 2026): a warning banner with **Restore** in it for whoever can restore. Pass it to `AVPage`'s `banner`,
 * **first in the list**, above the rejected or backlogged one the AV may also have; and set the header's `deleted`, so the page can't be changed.
 * In the left column, not `notice`: across the page, the open ⋮ menu (Delete permanently) would cover part of Restore.
 */
export const deletedBanner = ({ onRestore }: DeletedBannerOptions = {}): BannerProps => ({
  tone: 'warning',
  title: 'This Added Value was deleted',
  live: 'off',
  ...(onRestore
    ? { children: 'Restore it to make changes.', actionLabel: 'Restore', onAction: onRestore }
    : { children: 'To have it restored, send its link to your domain admin.' }),
});
