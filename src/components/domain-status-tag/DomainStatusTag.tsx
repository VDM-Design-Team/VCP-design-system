import * as React from 'react';
import { Tag, type TagProps } from '../../atoms/tag';

/**
 * DomainStatusTag — a domain's status as a tag: **Active** (green) or **Inactive** (grey). A component: a `Tag` plus the status
 * mapping.
 *
 * **This is the one owner of domain statuses**: which there are, what each is called and which colour it wears. The Domains list
 * draws it on every row (`DomainItem`'s `status`) and a domain's own page beside its address, so the two cannot disagree and no call
 * site picks a colour. It is to domains what `AccountStatusTag` is to accounts. Part of the V2 Domains AV (VCP-14294, audit brief
 * SA-D05), designed in Figma on 3 Dec 2026 (VCP Pages - Flows → Domain Page, "Domain settings · VCP v2").
 *
 * - **The status is words, not a dot.** Inactive domains stay in the list, so the word is what tells them apart.
 * - **There is no red domain status.** A domain that is switched off is Inactive, and grey: nothing in it is lost.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the
 * token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type DomainStatus = 'active' | 'inactive';

const STATUS: Record<DomainStatus, { label: string; tone: NonNullable<TagProps['tone']> }> = {
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
};

/** Both domain statuses, in the order a list shows them. */
export const DOMAIN_STATUSES: readonly DomainStatus[] = ['active', 'inactive'];

/** What a status is called: "Active". */
export const domainStatusLabel = (status: DomainStatus): string => STATUS[status].label;

export interface DomainStatusTagProps extends Omit<TagProps, 'tone' | 'children'> {
  /** The domain's status. */
  status: DomainStatus;
}

export const DomainStatusTag = React.forwardRef<HTMLSpanElement, DomainStatusTagProps>(({ status, size = 'sm', ...props }, ref) => (
  <Tag ref={ref} size={size} tone={STATUS[status].tone} {...props}>
    {STATUS[status].label}
  </Tag>
));
DomainStatusTag.displayName = 'DomainStatusTag';
