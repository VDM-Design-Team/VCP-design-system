import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { FlowJourney, type FlowJourneyVisit } from './FlowJourney';

const GIO = { name: 'Giovanni P. Monterola' };
const QA = { name: 'QA-Normal' };

/** Product → Development → Quality Assurance → Product: a route with a return visit. */
const ROUTE: FlowJourneyVisit[] = [
  { id: 'v1', domain: 'Product', status: 'Completed', assignee: GIO, start: '2026-11-03', due: '2026-11-05', points: 1, href: '#product-1' },
  { id: 'v2', domain: 'Development', status: 'In Progress', assignee: QA, start: '2026-11-06', due: '2026-11-12', points: 2, href: '#development' },
  { id: 'v3', domain: 'Quality Assurance' },
  { id: 'v4', domain: 'Product' },
];

const meta = {
  title: 'Components/Display/FlowJourney',
  component: FlowJourney,
  parameters: {
    docs: {
      description: {
        component:
          'Where an AV going through a flow stands: every visit in order with its own status, assignee, dates and points, and the whole flow’s progress. ' +
          'The visit you are viewing and the visit the flow is at are labelled apart; the whole flow is completed only when its own record says so.',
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
  args: { flowName: 'Build, test, then final review', visits: ROUTE, viewedId: 'v1', activeId: 'v2', flowStatus: 'in-progress' },
} satisfies Meta<typeof FlowJourney>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Viewing Product's AV, which is Completed, while the flow is at Development. The page says Product's part is done and
 * the flow carries on: Product's Completed is not the flow's.
 */
export const PartDoneFlowContinues: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Product’s part is completed. The flow carries on in Development.')).toBeInTheDocument();
    await expect(canvas.queryByText('Flow completed.')).not.toBeInTheDocument();
    const steps = within(canvas.getByRole('list', { name: 'Journey of Build, test, then final review' })).getAllByRole('listitem');
    await expect(steps).toHaveLength(4);
    await expect(steps[0]).toHaveTextContent('You’re viewing this');
    await expect(steps[1]).toHaveTextContent('Now here');
    // The return visit is its own step, and the steps the flow hasn't reached show no details.
    await expect(steps[3]).toHaveTextContent('Step 4: ProductNot reached yet');
    // Two links to Product's AVs would read the same; the step number tells them apart.
    const link = canvas.getByRole('link', { name: 'Step 2: Development' });
    await expect(link).toBeInTheDocument();
    // The link colour at rest: a step that opens its AV is told from one that doesn't before it is hovered.
    await expect(link).toHaveClass('text-text-link-default');
  },
};

/** Viewing the visit the flow is at: both labels on one step. */
export const ViewingTheActiveStep: Story = { args: { viewedId: 'v2' } };

/**
 * Reached visits with values missing: "Not assigned yet" and "Not set", never 0. Points of 0 are shown as 0. With no
 * dates, "Not set" once; with one, the arrow stays and says which end is missing.
 */
export const MissingDetails: Story = {
  args: {
    viewedId: 'v3',
    activeId: 'v3',
    visits: [
      { id: 'v1', domain: 'Product', status: 'Completed', assignee: GIO, start: '2026-11-03', due: '2026-11-05', points: 0 },
      { id: 'v2', domain: 'Development', status: 'Completed', assignee: QA, start: '2026-11-06', points: 2 },
      { id: 'v3', domain: 'Quality Assurance', status: 'Accepted' },
      { id: 'v4', domain: 'Product' },
    ],
  },
  play: async ({ canvasElement }) => {
    const [first, second, third] = within(canvasElement).getAllByRole('listitem');
    await expect(first).toHaveTextContent('0 pts');
    await expect(second).toHaveTextContent(/Dates\s*\S+\s*→\s*to\s*Not set\s*Points/);
    await expect(third).toHaveTextContent('Not assigned yet');
    await expect(third).toHaveTextContent(/Dates\s*Not set\s*Points/);
  },
};

/** The flow's own record says it is done: then, and only then, "Flow completed". */
export const FlowCompleted: Story = {
  args: {
    flowStatus: 'completed',
    activeId: undefined,
    viewedId: 'v4',
    visits: ROUTE.map((v, i) => ({ ...v, status: 'Completed' as const, assignee: i % 2 ? QA : GIO, start: '2026-11-03', due: '2026-11-20', points: i + 1 })),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Flow completed.')).toBeInTheDocument();
  },
};

/**
 * Every visit says Completed, but the flow's record doesn't say the flow is: no "Flow completed". It is never worked out
 * from the visits.
 */
export const NotInferredFromVisits: Story = {
  args: {
    flowStatus: undefined,
    activeId: undefined,
    visits: ROUTE.map((v) => ({ ...v, status: 'Completed' as const })),
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByText('Flow completed.')).not.toBeInTheDocument();
  },
};

/** A long route with a domain coming back twice: each visit is its own numbered step. */
export const LongRoute: Story = {
  args: {
    flowName: 'Full launch',
    viewedId: 'l3',
    activeId: 'l3',
    visits: [
      { id: 'l1', domain: 'Product', status: 'Completed', assignee: GIO, start: '2026-10-01', due: '2026-10-03', points: 1 },
      { id: 'l2', domain: 'Development', status: 'Completed', assignee: QA, start: '2026-10-04', due: '2026-10-15', points: 5 },
      { id: 'l3', domain: 'Product', status: 'Review', assignee: GIO, start: '2026-10-16', due: '2026-10-18', points: 1 },
      { id: 'l4', domain: 'Content' },
      { id: 'l5', domain: 'Besa Digital Funnels' },
      { id: 'l6', domain: 'Development' },
      { id: 'l7', domain: 'Product' },
    ],
  },
};

/**
 * Before the AV is accepted: the flow its initiator chose. No steps or progress yet, only the route, who chose it, and
 * that the Admin of the AV's domain decides when accepting it.
 */
export const Proposed: Story = {
  args: {
    flowStatus: 'proposed',
    proposedBy: 'Eve Kestrel',
    domain: 'Product',
    viewedId: undefined,
    activeId: undefined,
    visits: ROUTE.map(({ id, domain }) => ({ id, domain })),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Proposed').parentElement).toHaveTextContent(
      'Proposed by Eve Kestrel. Product’s Admin decides when accepting it, and can change it.',
    );
    const route = canvas.getByRole('list', { name: 'Route of Build, test, then final review' });
    await expect(within(route).getAllByRole('listitem')).toHaveLength(4);
    // Nothing is under way: no journey, no statuses, no "Now here".
    await expect(canvas.queryByRole('list', { name: /^Journey of/ })).not.toBeInTheDocument();
    await expect(canvas.queryByText('Now here')).not.toBeInTheDocument();
    await expect(canvas.queryByText('Not reached yet')).not.toBeInTheDocument();
  },
};

/**
 * A proposed flow whose route starts at another domain (4.0.0): Development's AV, on Development's flow "Design first".
 * Development's Admin decides, and the card says the work goes to Design (BESA) first, as the accept dialog does.
 */
export const ProposedStartsElsewhere: Story = {
  name: 'Proposed, starts elsewhere',
  args: {
    flowName: 'Design first',
    flowStatus: 'proposed',
    proposedBy: 'Marvin Ode',
    domain: 'Development',
    viewedId: undefined,
    activeId: undefined,
    visits: [
      { id: 'v1', domain: 'Design (BESA)' },
      { id: 'v2', domain: 'Development' },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Proposed').parentElement).toHaveTextContent(
      'Proposed by Marvin Ode. Development’s Admin decides when accepting it, and can change it. It goes to Design (BESA) first.',
    );
  },
};

/** The route only, before the flow starts: the four states around a proposal (FigJam AV · 12, approved 3 Dec 2026). */
const NOT_STARTED = { proposedBy: 'Eve Kestrel', domain: 'Product', viewedId: undefined, activeId: undefined, visits: ROUTE.map(({ id, domain }) => ({ id, domain })) };

/** A Draft's flow: chosen, not proposed yet. Nobody else sees the Draft; the Admin decides once it is submitted. */
export const Chosen: Story = {
  args: { ...NOT_STARTED, flowStatus: 'chosen' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Chosen').parentElement).toHaveTextContent(
      'Chosen by Eve Kestrel, not proposed yet. When the AV is submitted, Product’s Admin sees it and decides.',
    );
    await expect(canvas.getByRole('list', { name: 'Route of Build, test, then final review' })).toBeInTheDocument();
    await expect(canvas.queryByRole('list', { name: /^Journey of/ })).not.toBeInTheDocument();
  },
};

/** Moved to the Backlog before it was accepted: the flow stays proposed, not started. */
export const ProposedInBacklog: Story = {
  name: 'Proposed, in the Backlog',
  args: { ...NOT_STARTED, flowStatus: 'proposed-backlog' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Proposed').parentElement).toHaveTextContent(
      'Proposed by Eve Kestrel, not started: the AV is in the Backlog. When it is moved to Pending, Product’s Admin decides when accepting it.',
    );
    await expect(canvas.queryByText('Now here')).not.toBeInTheDocument();
  },
};

/** Rejected before it was accepted: the flow stays proposed, not started, and is decided again if the AV is reopened. */
export const ProposedRejected: Story = {
  name: 'Proposed, rejected',
  args: { ...NOT_STARTED, flowStatus: 'proposed-rejected' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Proposed').parentElement).toHaveTextContent(
      'Proposed by Eve Kestrel, not started: the AV was rejected before it was accepted. If it is reopened, Product’s Admin decides again.',
    );
  },
};

/**
 * Paused: Development's AV was moved to the Backlog mid-flow. The flow waits there, labelled "Paused here", and carries
 * on when the AV is moved out. Seen from Product's visit, whose part is done.
 */
export const Paused: Story = {
  args: { flowStatus: 'paused', visits: ROUTE.map((v) => (v.id === 'v2' ? { ...v, status: 'Backlog' as const } : v)), viewedId: 'v1', activeId: 'v2' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Paused').parentElement).toHaveTextContent(
      'Paused at Development, step 2 of 4: Development’s AV is in the Backlog. The flow carries on when it is moved out.',
    );
    await expect(canvas.getByText(/^Product’s part is completed\./)).toHaveTextContent('Product’s part is completed. The flow is paused at Development.');
    const steps = within(canvas.getByRole('list', { name: 'Journey of Build, test, then final review' })).getAllByRole('listitem');
    await expect(steps[1]).toHaveTextContent('Paused here');
    await expect(canvas.queryByText('Now here')).not.toBeInTheDocument();
  },
};

/**
 * A step whose flow leaves some of the domain's stages out (the flow editor's Customize): the visit you are viewing
 * lists the stages it goes through, and the ones left out.
 */
export const StagesAtThisStep: Story = {
  args: {
    viewedId: 'v2',
    visits: ROUTE.map((v) =>
      v.id === 'v2'
        ? { ...v, stages: ['Pending', 'In Progress', 'For review', 'Ready for deploy', 'Handoff', 'Completed'], leftOut: ['For QA', 'In QA'] }
        : v,
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stages = canvas.getByRole('list', { name: 'Stages of Development at step 2' });
    await expect(within(stages).getAllByRole('listitem')).toHaveLength(6);
    await expect(canvas.getByText('2 stages left out: For QA, In QA')).toBeInTheDocument();
  },
};

/** Development handed off; Quality Assurance's Admin rejected its visit, so the flow's record says it stopped there. */
const STOPPED: FlowJourneyVisit[] = [
  { id: 'v1', domain: 'Product', status: 'Completed', assignee: GIO, start: '2026-11-03', due: '2026-11-05', points: 1, href: '#product-1' },
  { id: 'v2', domain: 'Development', status: 'Completed', assignee: QA, start: '2026-11-06', due: '2026-11-12', points: 2, href: '#development' },
  { id: 'v3', domain: 'Quality Assurance', status: 'Rejected', href: '#qa' },
  { id: 'v4', domain: 'Product' },
];

/**
 * The flow stopped: Quality Assurance's Admin rejected its visit. The summary says where, that visit is "Stopped here"
 * instead of "Now here", and the visit after it is "Not reached", not "yet": the flow won't get there unless it is
 * reopened. Viewing the visit that was rejected.
 */
export const Stopped: Story = {
  args: { flowStatus: 'stopped', visits: STOPPED, viewedId: 'v3', activeId: 'v3' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Flow stopped').parentElement).toHaveTextContent('Flow stopped at Quality Assurance, step 3 of 4.');
    await expect(canvas.queryByText(/^In progress/)).not.toBeInTheDocument();
    const steps = within(canvas.getByRole('list', { name: 'Journey of Build, test, then final review' })).getAllByRole('listitem');
    await expect(steps[2]).toHaveTextContent('Stopped here');
    await expect(steps[2]).toHaveTextContent('Rejected');
    await expect(canvas.queryByText('Now here')).not.toBeInTheDocument();
    await expect(steps[3]).toHaveTextContent('Step 4: ProductNot reached');
    await expect(steps[3]).not.toHaveTextContent('Not reached yet');
  },
};

/** The same stopped flow, seen from Development's visit, whose part was done: its page says the flow stopped further on. */
export const StoppedSeenFromAnEarlierStep: Story = {
  args: { flowStatus: 'stopped', visits: STOPPED, viewedId: 'v2', activeId: 'v3' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/^Development’s part is completed\./)).toHaveTextContent(
      'Development’s part is completed. The flow stopped at Quality Assurance.',
    );
    await expect(canvas.getByRole('link', { name: 'Step 3: Quality Assurance' })).toBeInTheDocument();
  },
};

/** The stopped flow in the dark theme: the critical marker and the filled "Stopped here" keep their contrast. */
export const StoppedInDark: Story = {
  args: { flowStatus: 'stopped', visits: STOPPED, viewedId: 'v2', activeId: 'v3' },
  render: (args) => (
    <div className="dark bg-surface-canvas p-4">
      <FlowJourney {...args} />
    </div>
  ),
};

export const Loading: Story = { args: { status: 'loading' } };

/** The journey couldn't load. The flow itself is unaffected, and the card says so. */
export const Failed: Story = { args: { status: 'error', onRetry: () => {} } };

/** Every colour is a semantic token, so the dark theme comes for free via `.dark`. */
export const LightAndDark: Story = {
  name: 'Light and dark',
  render: (args) => (
    <div className="flex flex-col gap-4">
      <FlowJourney {...args} title="Flow (light)" />
      <div className="dark bg-surface-canvas p-4">
        <FlowJourney {...args} title="Flow (dark)" />
      </div>
    </div>
  ),
};
