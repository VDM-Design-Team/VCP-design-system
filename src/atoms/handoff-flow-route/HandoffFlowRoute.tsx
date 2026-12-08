import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { Icon } from '../icon';

/**
 * HandoffFlowRoute — the route a flow sends an Added Value along, as its domains in order with an arrow between each:
 * "Product → Development → Product". An atom: one line of text that wraps, and `Icon` for the arrows.
 *
 * - **The order is the meaning**, so it is an `<ol>`: a screen reader hears "Route, list, 3 items: Product, Development,
 *   Product". The arrows are decoration (`aria-hidden`), not words.
 * - **A repeat visit is its own step.** "Product → Development → Product" has three steps, and the third is a second
 *   visit to Product, not the first one again. Steps are shown as given; nothing is merged or de-duplicated.
 * - **It wraps between steps, never inside a domain's name**, so a long route reads as lines of whole names.
 * - **`emphasizeFirst`** sets the first step in the primary text colour and a heavier weight: where the work starts, in
 *   a route that hasn't started yet (the accept dialog, a proposed flow). Since 4.0.0 it need not be the flow's domain.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
const route = cva('m-0 flex list-none flex-wrap items-center p-0 font-sans', {
  variants: {
    size: {
      sm: 'gap-x-1.5 gap-y-0.5 text-caption-md-regular',
      md: 'gap-x-2 gap-y-1 text-body-sm-regular',
    },
  },
  defaultVariants: { size: 'md' },
});

export interface HandoffFlowRouteProps extends Omit<React.OlHTMLAttributes<HTMLOListElement>, 'children'> {
  /** The domains, in the order the work visits them. The first is where the work starts. */
  steps: readonly string[];
  /** `md` (14) in a list of flows; `sm` (12) in a dense spot such as a preview or a table cell. */
  size?: 'sm' | 'md';
  /** Set the first step (where the work starts) apart: primary colour, medium weight. */
  emphasizeFirst?: boolean;
  /** The list's accessible name. */
  label?: string;
}

export const HandoffFlowRoute = React.forwardRef<HTMLOListElement, HandoffFlowRouteProps>(
  ({ className, steps, size = 'md', emphasizeFirst = false, label = 'Route', ...props }, ref) => (
    <ol ref={ref} aria-label={label} className={cn(route({ size }), 'text-text-secondary', className)} {...props}>
      {steps.map((step, i) => (
        // Steps repeat by design (a return visit), so the index is part of the key.
        <li key={`${i}-${step}`} className={cn('flex items-center', size === 'sm' ? 'gap-1.5' : 'gap-2')}>
          {i > 0 && <Icon name="arrow-right" size={size === 'sm' ? 12 : 16} aria-hidden="true" className="shrink-0 text-text-tertiary" />}
          <span
            className={cn(
              'whitespace-nowrap',
              emphasizeFirst && i === 0 && (size === 'sm' ? 'text-caption-md-medium' : 'text-body-sm-medium'),
              emphasizeFirst && i === 0 && 'text-text-primary',
            )}
          >
            {step}
          </span>
        </li>
      ))}
    </ol>
  ),
);
HandoffFlowRoute.displayName = 'HandoffFlowRoute';
