import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { HandoffFlowJourney, type HandoffFlowJourneyVisit } from './HandoffFlowJourney';

/** Product → Development: Product's flow "Build in Development", from FigJam AV · 12. */
const TWO: HandoffFlowJourneyVisit[] = [
  { id: 'v1', domain: 'Product', status: 'Completed' },
  { id: 'v2', domain: 'Development', status: 'In Progress' },
];

/** Product → Development → Quality Assurance → Product: a route with a return visit, two steps to a line. */
const FOUR: HandoffFlowJourneyVisit[] = [
  { id: 'v1', domain: 'Product', status: 'Completed' },
  { id: 'v2', domain: 'Development', status: 'In Progress' },
  { id: 'v3', domain: 'Quality Assurance' },
  { id: 'v4', domain: 'Product' },
];

/** The route before it starts: no visit has a status of its own yet. */
const routeOnly = (visits: HandoffFlowJourneyVisit[]) => visits.map(({ id, domain }) => ({ id, domain }));

/** The selected step: the list item marked as the current step. */
const selected = (canvasElement: HTMLElement, flowName: string) =>
  within(within(canvasElement).getByRole('list', { name: `Route of ${flowName}` }))
    .getAllByRole('listitem')
    .find((li) => li.getAttribute('aria-current') === 'step');

/** The selected step's status tooltip: drawn in a portal, outside the canvas, and shown by its positioner's opacity. */
const statusTooltip = () => {
  const bubble = within(document.body).getByRole('tooltip');
  return { bubble, isOpen: () => bubble.parentElement?.classList.contains('opacity-100') ?? false };
};

const meta = {
  title: 'Components/Display/HandoffFlowJourney',
  component: HandoffFlowJourney,
  parameters: {
    docs: {
      description: {
        component:
          'The Flow card of an AV on a flow: the route’s domains as pills joined by arrows, and the step the AV is at selected, with the AV’s ' +
          'status there in a callout on hover and focus. Nothing else. Designed on FigJam AV · 12, approved 3 Dec 2026. ' +
          'While the flow waits at an inactive domain, one line under the steps says so (Figma VCP Pages - Flows, 05).',
      },
    },
  },
  decorators: [
    /* The width of the AV page's right column. */
    (Story) => (
      <div className="max-w-sm bg-surface-canvas p-4">
        <Story />
      </div>
    ),
  ],
  args: { flowName: 'Build in Development', visits: TWO, activeId: 'v2', flowStatus: 'in-progress' },
} satisfies Meta<typeof HandoffFlowJourney>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Under way: the flow is at Development, In Progress. The steps, the selected one and its status, and no other text: no
 * flow name, no sentence, no per-step details.
 */
export const InProgress: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const steps = within(canvas.getByRole('list', { name: 'Route of Build in Development' })).getAllByRole('listitem');
    await expect(steps).toHaveLength(2);
    await expect(steps[1]).toHaveAttribute('aria-current', 'step');
    await expect(steps[1]).toHaveTextContent('Development, now here: In Progress');
    await expect(steps[0]).not.toHaveAttribute('aria-current');
    // Only the selected step says a status.
    await expect(steps[0]).toHaveTextContent(/^Product$/);
    // The flow's name names the route for a screen reader; it isn't shown.
    await expect(canvas.queryByText('Build in Development')).not.toBeInTheDocument();
    await expect(canvas.queryByText(/step \d of \d|Now at|Proposed by/)).not.toBeInTheDocument();
    // The steps are plain, not links (decided 3 Dec 2026).
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  },
};

/**
 * On Product's AV, its part done: the same card. The step the flow is at now is selected, not the AV you are on
 * (decided 3 Dec 2026). `viewedId` is no longer used.
 */
export const SeenFromAnEarlierStep: Story = {
  args: { viewedId: 'v1' },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toHaveTextContent('Development, now here: In Progress');
  },
};

/**
 * More than two steps go two to a line, here with the flow at step 3 on the second line. The list still counts only the
 * steps.
 */
export const TwoToALine: Story = {
  args: { flowName: 'Build, test, then final review', visits: FOUR.map((v) => (v.id === 'v3' ? { ...v, status: 'Review' as const } : v.id === 'v2' ? { ...v, status: 'Completed' as const } : v)), activeId: 'v3' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const steps = within(canvas.getByRole('list', { name: 'Route of Build, test, then final review' })).getAllByRole('listitem');
    await expect(steps).toHaveLength(4);
    await expect(steps[2]).toHaveTextContent('Quality Assurance, now here: Review');
    // Step 3 starts the second line.
    await expect(steps[2].getBoundingClientRect().top).toBeGreaterThan(steps[0].getBoundingClientRect().bottom);
  },
};

/** A long route with domains coming back: each visit is its own step, and the flow is at the first visit's return. */
export const LongRoute: Story = {
  args: {
    flowName: 'Full launch',
    activeId: 'l3',
    visits: [
      { id: 'l1', domain: 'Product', status: 'Completed' },
      { id: 'l2', domain: 'Development', status: 'Completed' },
      { id: 'l3', domain: 'Product', status: 'Review' },
      { id: 'l4', domain: 'Content' },
      { id: 'l5', domain: 'Besa Digital Funnels' },
      { id: 'l6', domain: 'Development' },
      { id: 'l7', domain: 'Product' },
    ],
  },
  play: async ({ canvasElement }) => {
    const steps = within(within(canvasElement).getByRole('list', { name: 'Route of Full launch' })).getAllByRole('listitem');
    await expect(steps).toHaveLength(7);
    await expect(steps[2]).toHaveAttribute('aria-current', 'step');
    await expect(steps[0]).not.toHaveAttribute('aria-current');
  },
};

/** The flow's own record says it is done: the last step, Completed. */
export const Completed: Story = {
  args: { flowStatus: 'completed', activeId: undefined, visits: TWO.map((v) => ({ ...v, status: 'Completed' as const })) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toHaveTextContent('Development, finished here: Completed');
  },
};

/**
 * Every visit says Completed, but the flow's record doesn't say the flow is: the step the flow is at stays selected. The
 * flow is never worked out from the visits.
 */
export const NotInferredFromVisits: Story = {
  args: { flowName: 'Build, test, then final review', activeId: 'v2', visits: FOUR.map((v) => ({ ...v, status: 'Completed' as const })) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build, test, then final review')).toHaveTextContent('Development, now here: Completed');
  },
};

/** Paused: Development's AV was moved to the Backlog mid-flow. Its step is selected, Backlog. */
export const Paused: Story = {
  args: { flowStatus: 'paused', visits: TWO.map((v) => (v.id === 'v2' ? { ...v, status: 'Backlog' as const } : v)) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toHaveTextContent('Development, paused here: Backlog');
  },
};

/** Stopped: Development's Admin rejected its visit, so the flow's record says it stopped there. */
export const Stopped: Story = {
  args: { flowStatus: 'stopped', visits: TWO.map((v) => (v.id === 'v2' ? { ...v, status: 'Rejected' as const } : v)) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toHaveTextContent('Development, stopped here: Rejected');
  },
};

/** The stopped flow in the dark theme, its step focused: the selected pill and the tooltip's tag keep their contrast. */
export const StoppedInDark: Story = {
  args: { flowStatus: 'stopped', visits: TWO.map((v) => (v.id === 'v2' ? { ...v, status: 'Rejected' as const } : v)) },
  render: (args) => (
    <div className="dark bg-surface-canvas p-4 pt-16">
      <HandoffFlowJourney {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    within(canvasElement).getByText('Development').focus();
    const { bubble, isOpen } = statusTooltip();
    await waitFor(() => expect(isOpen()).toBe(true));
    await expect(bubble).toHaveTextContent('Rejected');
  },
};

/** Before it starts, on a Draft: the AV's own step is selected, Draft (the state says it when the visit has no status). */
export const Chosen: Story = {
  args: { flowStatus: 'chosen', domain: 'Product', activeId: undefined, visits: routeOnly(TWO) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toHaveTextContent('Product, now here: Draft');
  },
};

/** Submitted, not accepted yet: the AV's own step, Pending. */
export const Proposed: Story = {
  args: { flowStatus: 'proposed', domain: 'Product', activeId: undefined, visits: routeOnly(TWO) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toHaveTextContent('Product, now here: Pending');
  },
};

/**
 * A route that starts at another domain (4.0.0): Development's AV on its flow "Design first". The AV is in Development, so
 * Development's step is selected, not the first (decided 3 Dec 2026).
 */
export const ProposedStartsElsewhere: Story = {
  name: 'Proposed, starts elsewhere',
  args: { flowName: 'Design first', flowStatus: 'proposed', domain: 'Development', activeId: undefined, visits: routeOnly(TWO) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Design first')).toHaveTextContent('Development, now here: Pending');
  },
};

/** The AV's domain isn't on the route: no step is selected, and no status to show. */
export const ProposedDomainNotOnRoute: Story = {
  name: 'Proposed, its domain not on the route',
  args: { flowStatus: 'proposed', domain: 'Content', activeId: undefined, visits: routeOnly(TWO) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toBeUndefined();
    await expect(within(canvasElement).queryByText('Pending')).not.toBeInTheDocument();
  },
};

/** Moved to the Backlog before it was accepted: the flow stays proposed, and the AV's step says Backlog. */
export const ProposedInBacklog: Story = {
  name: 'Proposed, in the Backlog',
  args: { flowStatus: 'proposed-backlog', domain: 'Product', activeId: undefined, visits: routeOnly(TWO) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toHaveTextContent('Product, now here: Backlog');
  },
};

/** Rejected before it was accepted: the flow stays proposed, and the AV's step says Rejected. */
export const ProposedRejected: Story = {
  name: 'Proposed, rejected',
  args: { flowStatus: 'proposed-rejected', domain: 'Product', activeId: undefined, visits: routeOnly(TWO) },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toHaveTextContent('Product, now here: Rejected');
  },
};

/** A visit's own status wins over the state's: a proposal whose AV is Initiated says so. */
export const VisitStatusWins: Story = {
  args: { flowStatus: 'proposed', domain: 'Product', activeId: undefined, visits: [{ id: 'v1', domain: 'Product', status: 'Initiated' }, { id: 'v2', domain: 'Development' }] },
  play: async ({ canvasElement }) => {
    await expect(selected(canvasElement, 'Build in Development')).toHaveTextContent('Product, now here: Initiated');
  },
};

/**
 * The status shows on hover and on keyboard focus (Ali, 3 Dec 2026), in the system's `Tooltip`, so the card keeps no
 * room for it: its `callout`, 2 all round with a pointer at the step (Ali, 7 Dec 2026, Figma 05b). The selected step is
 * the only tab stop, and Escape closes it with focus left on the step. A screen reader hears the status in the step's
 * own words, so the callout doesn't describe the step a second time.
 */
export const StatusOnHoverAndFocus: Story = {
  decorators: [
    /* Room above the card for the tooltip, so it opens on its own side in the snapshot. */
    (Story) => (
      <div className="pt-16">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const pill = canvas.getByText('Development');
    const { bubble, isOpen } = statusTooltip();
    await expect(bubble).toHaveTextContent('In Progress');
    // The callout's pointer, which a screen reader skips.
    await expect(bubble.querySelector('[aria-hidden="true"]')).not.toBeNull();
    await expect(isOpen()).toBe(false);
    // Not a description of the step: its words already say the status.
    await expect(pill).not.toHaveAttribute('aria-describedby');
    // The keyboard opens it, and Escape closes it, leaving focus on the step.
    await userEvent.tab();
    await expect(pill).toHaveFocus();
    await waitFor(() => expect(isOpen()).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(isOpen()).toBe(false));
    await expect(pill).toHaveFocus();
    // Only the selected step is a tab stop.
    await expect(canvas.getByText('Product')).not.toHaveAttribute('tabindex');
    pill.blur();
    // Hover opens it too, after the tooltip's delay.
    await userEvent.hover(pill);
    await waitFor(() => expect(isOpen()).toBe(true));
  },
};

/** Product → Marketing → Product: Product's flow "Marketing first" (Figma VCP Pages - Flows, 05). */
const MARKETING_FIRST: HandoffFlowJourneyVisit[] = [
  { id: 'm1', domain: 'Product', status: 'Completed' },
  { id: 'm2', domain: 'Marketing', status: 'Pending' },
  { id: 'm3', domain: 'Product' },
];

/** The warning line under the steps: the paragraph that holds the glyph. */
const waitingLine = (canvasElement: HTMLElement) =>
  within(canvasElement).queryByText((_, el) => el?.tagName === 'P' && /is inactive\. The flow waits there/.test(el.textContent ?? ''));

/**
 * The flow is under way at a domain that is inactive (Figma 05a, 7 Dec 2026): nobody on the route can move it on, so the
 * card says so under the steps, with a warning glyph. The one time the card says something at rest.
 */
export const WaitsAtAnInactiveDomain: Story = {
  args: {
    flowName: 'Marketing first',
    visits: MARKETING_FIRST,
    activeId: 'm2',
    unavailableDomains: { Marketing: 'inactive' },
  },
  play: async ({ canvasElement }) => {
    const line = waitingLine(canvasElement);
    await expect(line).toHaveTextContent('Marketing is inactive. The flow waits there until it is active again.');
    await expect(selected(canvasElement, 'Marketing first')).toHaveTextContent('Marketing, now here: Pending');
  },
};

/** Paused there (its AV in the Backlog), it still waits for the domain: the same line. */
export const PausedAtAnInactiveDomain: Story = {
  args: { ...WaitsAtAnInactiveDomain.args, flowStatus: 'paused' },
  play: async ({ canvasElement }) => {
    await expect(waitingLine(canvasElement)).toBeInTheDocument();
  },
};

/**
 * No line when nothing waits: the flow is at a domain where Handoff Flows is off (AVs already on a flow finish it), and the
 * inactive domain is a step it hasn't reached yet.
 */
export const NoLineUntilItWaits: Story = {
  args: {
    flowName: 'Build, test, then final review',
    visits: FOUR.map((v, i) => (i === 2 ? { ...v, domain: 'Marketing' } : v)),
    activeId: 'v2',
    unavailableDomains: { Development: 'flows-off', Marketing: 'inactive' },
  },
  play: async ({ canvasElement }) => {
    await expect(waitingLine(canvasElement)).toBeNull();
  },
};

/** Stopped or completed at an inactive domain, it isn't waiting for anything: no line. */
export const NoLineWhenStopped: Story = {
  args: { ...WaitsAtAnInactiveDomain.args, flowStatus: 'stopped' },
  play: async ({ canvasElement }) => {
    await expect(waitingLine(canvasElement)).toBeNull();
  },
};

/** One line under the route: how `HandoffFlowChoice`'s `locked` shows it on the edit page. */
export const WithNote: Story = {
  args: { note: 'A flow can’t be changed when editing.' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('A flow can’t be changed when editing.')).toBeInTheDocument();
  },
};

export const Loading: Story = {
  args: { status: 'loading' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('Loading the flow');
  },
};

/** The card couldn't load. The AV and its flow are unaffected, and the card says so. */
export const Failed: Story = { args: { status: 'error', onRetry: () => {} } };

/** Every colour is a semantic token, so the dark theme comes for free via `.dark`. */
export const LightAndDark: Story = {
  name: 'Light and dark',
  args: { flowName: 'Build, test, then final review', visits: FOUR, activeId: 'v2' },
  render: (args) => (
    <div className="flex flex-col gap-4">
      <HandoffFlowJourney {...args} title="Flow (light)" />
      <div className="dark bg-surface-canvas p-4">
        <HandoffFlowJourney {...args} title="Flow (dark)" />
      </div>
    </div>
  ),
};
