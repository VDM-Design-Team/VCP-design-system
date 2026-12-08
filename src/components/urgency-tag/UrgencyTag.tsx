import * as React from 'react';
import { cn } from '../../lib/cn';
import { Icon, type IconName } from '../../atoms/icon';
import { Tag, type TagProps } from '../../atoms/tag';

/**
 * UrgencyTag — how urgent an Added Value is, as a glyph and a word. The owner
 * of VCP's urgency vocabulary and its urgency → glyph/colour mapping: this
 * file is where that mapping lives, and nowhere else.
 *
 * Read off the Figma `Urgency_Tag` set (`3330:314`), audit batch 5,
 * 11 September 2026.
 *
 * **The label is not the colour.** Every urgency writes its word in the same
 * neutral; only the glyph carries the temperature — a double caret down for
 * Low, an equals bar for Normal, a double caret up for High, a flame for
 * Urgent. That is the design's own decision and it is a good one: four
 * coloured words in a table column read as four unrelated statuses, whereas a
 * column of same-weight words with a rising glyph reads as a scale.
 *
 * It follows that **colour is never the only cue**. Each urgency has a
 * distinct glyph shape as well as a distinct hue, so the scale survives
 * greyscale and every kind of colour blindness (WCAG 1.4.1).
 *
 * **A `Tag` (`textual`, `neutral`), not a hand-rolled shell.** The label stays
 * neutral for every urgency — only the glyph carries the scale, set directly
 * on the `Icon` rather than through `Tag`'s own `tone`, since `tone` would
 * colour the label too. This is why the piece lives in `src/components/`, not
 * `src/atoms/`: it composes `Tag`, so the atom-composition rule moves it down
 * a tier — the vocabulary it carries doesn't change that, only the import
 * does (see CLAUDE.md).
 *
 * Every class below resolves to a design token from the VCP Figma variables.
 * If you need a value that isn't here, add the token in `tokens/` first —
 * never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type AVUrgency = 'Low' | 'Normal' | 'High' | 'Urgent';

/** Every urgency, least to most. For pickers, filters, legends and tests. */
/** The Urgency column's header tooltip: Figma's copy, with "Added Value" for Figma's "task" (decided 17 November 2026). Pass it as a `ColumnHint`'s `text`. */
export const URGENCY_COLUMN_HINT = 'Indicates how urgent or important an Added Value is compared to others';

export const AV_URGENCIES: readonly AVUrgency[] = ['Low', 'Normal', 'High', 'Urgent'];

/* THE mapping — every row measured off the Figma `Urgency_Tag` set, Textual
   style. If you are writing `icon={urgency === 'Urgent' ? …}` at a call site,
   the line you want is already here.

   Figma paints the flame with `accent.critical.filled.surface.default`, a
   background token used as a foreground. `accent.critical.outline.content.default`
   is the same value in the right family, so that is what is used here — the
   pixels are identical. Raised with design, 11 September 2026.

   The flame is **solid** and is the design's own: Figma draws Heroicons'
   mini `fire`, kept as the in-house `fire-solid` glyph — Phosphor's flames
   don't match it at 20. The other three are Phosphor regular, as in Figma
   (AV table review, 5 October 2026). */
const URGENCY: Record<AVUrgency, { icon: IconName; className: string }> = {
  Low: { icon: 'caret-double-down', className: 'text-accent-success-outline-content-default' },
  Normal: { icon: 'equals', className: 'text-neutral-outline-content-default' },
  High: { icon: 'caret-double-up', className: 'text-accent-warning-outline-content-default' },
  Urgent: { icon: 'fire-solid', className: 'text-accent-critical-outline-content-default' },
};

/**
 * An urgency's glyph alone, in its colour: for a place that draws the urgency its own way (a picker's row, the
 * picked value in a field) and must not say the mapping again. Decorative: the word beside it names the urgency.
 */
export function UrgencyGlyph({ urgency, size = 'sm', className }: { urgency: AVUrgency; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const { icon, className: tone } = URGENCY[urgency];
  return <Icon name={icon} size={size} aria-hidden="true" className={cn('shrink-0', tone, className)} />;
}

/** How the tag is drawn: the glyph and word alone (the default), on a pale fill, or in a bordered pill. */
export type UrgencyTagVariant = 'textual' | 'tonal' | 'outline';

/* The hue each urgency wears when the tag has a fill or a border. The label stays neutral; the fill
   or border is the glyph's own colour family, so the scale still reads as one. */
const URGENCY_TONE: Record<AVUrgency, NonNullable<TagProps['tone']>> = {
  Low: 'success',
  Normal: 'neutral',
  High: 'warning',
  Urgent: 'critical',
};

/* The glyph follows the tag's size, as the tag docs' table sets it: 20 in the 28 (the default), 16 in the 24, 24 in the 32. */
const GLYPH_SIZE = { xs: 'sm', sm: 'sm', md: 'md', lg: 'lg' } as const;

export interface UrgencyTagProps extends Omit<TagProps, 'tone' | 'variant' | 'icon' | 'trailingIcon' | 'children'> {
  urgency: AVUrgency;
  /** `textual` (default), `tonal` (a pale fill) or `outline` (a bordered pill), as the design's Urgency_Tag set draws them. */
  variant?: UrgencyTagVariant;
}

export const UrgencyTag = React.forwardRef<HTMLSpanElement, UrgencyTagProps>(
  ({ className, urgency, variant = 'textual', size = 'md', ...props }, ref) => {
    const glyphSize = GLYPH_SIZE[size ?? 'md'];
    const { icon, className: tone } = URGENCY[urgency];
    return (
      <Tag
        ref={ref}
        size={size}
        variant={variant}
        tone={variant === 'textual' ? 'neutral' : URGENCY_TONE[urgency]}
        /* Decorative: the word beside it already says which urgency this is,
           so naming the glyph too would make every cell announce twice. */
        /* md = Figma's 20 glyph in the 28 tag (was lg, 24). */
        icon={<Icon name={icon} size={glyphSize} className={cn('shrink-0', tone)} />}
        /* The label stays neutral on a fill or a border; the glyph carries the colour. */
        className={cn(variant !== 'textual' && 'text-text-secondary', className)}
        {...props}
      >
        {urgency}
      </Tag>
    );
  },
);
UrgencyTag.displayName = 'UrgencyTag';
