import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { TypeTag, TypeGlyph, AV_TYPES, AV_TYPE_NAME, AV_TYPE_DESCRIPTION } from './TypeTag';

const meta = {
  title: 'Components/Display/TypeTag',
  component: TypeTag,
  parameters: {
    docs: {
      description: {
        component:
          'An Added Value’s type — the owner of VCP’s type vocabulary and its type → ' +
          'glyph/colour mapping. **Type is a scale and the glyph is the scale**: same caret ' +
          'family, one more stroke each step, heaviest first. Unlike `StatusTag`’s, the ' +
          'vocabulary is closed — the design draws exactly three and the numbering is the ' +
          'meaning.',
      },
    },
  },
  args: { type: 'Type 3' },
  argTypes: {
    type: { control: 'radio', options: AV_TYPES },
  },
} satisfies Meta<typeof TypeTag>;

export default meta;
type Story = StoryObj<typeof meta>;

/** All three, heaviest first — the ranking the carets draw. */
export const AllTypes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {AV_TYPES.map((type) => (
        <TypeTag key={type} type={type} />
      ))}
      {/* With the ⓘ the design draws on the filled and bordered looks: one step below the glyph, 16 in the default and 20 in the largest (an exception to Figma's 20: see docs/type-tag.md). */}
      {AV_TYPES.map((type) => (
        <TypeTag key={`${type}-info`} type={type} variant="tonal" info />
      ))}
      <TypeTag type="Type 1" variant="tonal" size="lg" info />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const glyphs = Array.from(canvasElement.querySelectorAll('svg.text-text-tertiary'));
    await expect(glyphs).toHaveLength(4);
    /* 16 beside the default tag's 20 glyph; 20 beside the largest tag's 24. */
    await expect(glyphs.map((glyph) => Math.round(glyph.getBoundingClientRect().width))).toEqual([16, 16, 16, 20]);
  },
};

/** Stacked, as a table column shows them. */
export const AsAColumn: Story = {
  render: () => (
    <div className="flex w-40 flex-col items-start gap-1">
      {AV_TYPES.map((type) => (
        <TypeTag key={type} type={type} />
      ))}
    </div>
  ),
};

/** The glyph is decorative, so each tag announces its word exactly once. */
export const AnnouncesOnce: Story = {
  render: () => <TypeTag type="Type 1" />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Type 1')).toBeInTheDocument();
    await expect(canvasElement.textContent).toBe('Type 1');
  },
};

/**
 * `tooltip="full"`: the type's full name and what it covers, as the live AV page's ⓘ says them. The Detail card's
 * read-only Type uses it (decided 8 Dec 2026); tables keep the short line.
 */
export const FullTooltip: Story = {
  render: () => <TypeTag type="Type 2" variant="faint" info tooltip="full" />,
  play: async ({ canvasElement }) => {
    await userEvent.hover(within(canvasElement).getByText('Type 2'));
    const tip = await waitFor(() => within(document.body).getByRole('tooltip'));
    await expect(tip).toHaveTextContent('Type 2 - Indirect / Enablement / Optimization');
    await expect(tip).toHaveTextContent(AV_TYPE_DESCRIPTION['Type 2']);
  },
};

/**
 * `TypeGlyph`, `AV_TYPE_NAME` and `AV_TYPE_DESCRIPTION`: the pieces a place that draws a type its own way uses, so the
 * mapping is still said only here. `DetailCard`'s Type picker draws each row from them.
 */
export const GlyphNameAndDescription: Story = {
  render: () => (
    <ul className="m-0 flex w-96 list-none flex-col gap-4 p-0">
      {AV_TYPES.map((t) => (
        <li key={t} className="flex items-start gap-2">
          <TypeGlyph type={t} className="mt-0.5" />
          <span className="flex flex-col gap-1">
            <span className="text-label-sm-semibold text-text-primary">{`${t} - ${AV_TYPE_NAME[t]}`}</span>
            <span className="text-caption-md-regular text-text-secondary">{AV_TYPE_DESCRIPTION[t]}</span>
          </span>
        </li>
      ))}
    </ul>
  ),
  play: async ({ canvasElement }) => {
    /* The glyphs are drawn, not read. */
    const glyphs = Array.from(canvasElement.querySelectorAll('svg'));
    await expect(glyphs).toHaveLength(3);
    for (const g of glyphs) await expect(g).toHaveAttribute('aria-hidden', 'true');
  },
};
