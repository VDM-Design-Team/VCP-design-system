import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { FlowChoice, initialFlowChoice, type FlowChoiceLocked, type FlowChoiceProps, type FlowChoiceValue } from './FlowChoice';

const FLOWS = [
  { id: 'p-dev', name: 'Build in Development', steps: ['Product', 'Development'] },
  { id: 'p-dev-qa-p', name: 'Build, test, then final review', steps: ['Product', 'Development', 'Quality Assurance', 'Product'] },
];
const ALI = { flowId: 'p-dev', name: 'Build in Development', by: 'Ali H.' };

/** What a page does: it holds the choice, starting from the initiator's. */
function Choice({ start, ...props }: Omit<FlowChoiceProps, 'value' | 'onChange'> & { start?: FlowChoiceValue }) {
  const [value, setValue] = React.useState<FlowChoiceValue>(start ?? initialFlowChoice(props.suggested));
  return <FlowChoice {...props} value={value} onChange={setValue} />;
}

const meta = {
  title: 'Components/Forms/FlowChoice',
  component: FlowChoice,
  parameters: {
    docs: {
      description: {
        component:
          'Whether an Added Value stays in its domain or goes through one of the domain’s flows, and which. The chosen flow’s route and the next ' +
          'domain show before anything is confirmed. Used in the AV form (the initiator) and in the accept dialog (the Admin).',
      },
    },
  },
  decorators: [
    /* The frame steps aside for a story that lays itself out (`frame: 'none'`). */
    (Story, { parameters }) =>
      parameters.frame === 'none' ? (
        <Story />
      ) : (
        <div className="max-w-lg bg-surface-elevated p-6">
          <Story />
        </div>
      ),
  ],
  args: { domain: 'Product', flows: FLOWS, value: { mode: 'local' }, onChange: () => {} },
  render: ({ value, onChange: _o, ...args }) => <Choice {...args} start={value} />,
} satisfies Meta<typeof FlowChoice>;

export default meta;
type Story = StoryObj<typeof meta>;

/** As it opens with no flow chosen before: kept in Product. */
export const Default: Story = {};

/** Choosing a flow: the Flow list appears under the answer, and the chosen route and next domain under that. */
export const ChoosingAFlow: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('radio', { name: 'Send it through a flow' }));
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: /^Which flow/ }), 'p-dev');
    await expect(canvas.getByRole('list', { name: 'Route of Build in Development' })).toHaveTextContent('ProductDevelopment');
    await expect(canvas.getByText(/whose\s+Admin accepts it/)).toHaveTextContent('After Product’s part it goes to Development');
  },
};

/** The initiator's flow, as the Admin's dialog opens on it: its option says who chose it. */
export const InitiatorsChoice: Story = {
  args: { suggested: ALI, value: initialFlowChoice(ALI) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('combobox', { name: /^Which flow/ })).toHaveDisplayValue('Build in Development (chosen by Ali H.)');
  },
};

/** The initiator's flow has gone: nothing is chosen in its place, and the Admin is told. */
export const InitiatorsChoiceGone: Story = {
  args: { suggested: { flowId: 'old', name: 'Straight to Development', by: 'Ali H.' }, value: { mode: 'flow', flowId: 'old' } },
};

/** A confirm was tried with no flow: the Flow field says what it needs. */
export const FlowMissing: Story = { args: { value: { mode: 'flow', flowId: '' }, showRequired: true } };

/** The domain has no flows: "Send it through a flow" is off and says why. */
export const NoFlows: Story = {
  args: { flows: [] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('radio', { name: 'Send it through a flow' })).toBeDisabled();
  },
};

/** The flows are loading, with the initiator's flow waiting to be checked. */
export const Loading: Story = { args: { status: 'loading', suggested: ALI, value: initialFlowChoice(ALI) } };

/** The flows couldn't load: Retry, or keep it in Product. No flow can be confirmed meanwhile. */
export const Failed: Story = { args: { status: 'error', onRetry: () => {}, suggested: ALI, value: initialFlowChoice(ALI) } };

/**
 * In the AV form, as its own card beside "Initiate to other Domains". The initiator's choice is a starting point for
 * the Admin, and the hint says so.
 */
export const InTheForm: Story = {
  parameters: { frame: 'none' },
  args: {
    variant: 'card',
    value: { mode: 'flow', flowId: 'p-dev-qa-p' },
    flowHint: 'Product works on it first, then the flow’s other domains, one after another. The Admin sees your choice when accepting it, and can change it.',
  },
  decorators: [
    (Story) => (
      <div className="max-w-2xl bg-surface-canvas p-6">
        <Story />
      </div>
    ),
  ],
};

/**
 * A flow can’t be changed when editing (FigJam AV · 12, approved 3 Dec 2026). Editing a submitted AV whose flow is only
 * proposed: the AV page's Flow card, read-only, with the AV's own step selected, and one line under it.
 */
export const LockedProposal: Story = {
  name: 'Locked: proposed',
  parameters: { frame: 'none' },
  args: {
    variant: 'card',
    domain: 'Design (BESA)',
    locked: { name: 'Build in Development', steps: ['Design (BESA)', 'Development'], state: 'proposed' },
  },
  render: (args) => (
    <div className="max-w-sm bg-surface-canvas p-6">
      <FlowChoice {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByRole('region', { name: 'Flow' });
    const steps = within(within(card).getByRole('list', { name: 'Route of Build in Development' })).getAllByRole('listitem');
    await expect(steps[0]).toHaveTextContent('Design (BESA), now here: Pending');
    await expect(card).toHaveTextContent(/A flow can’t be changed when editing\.$/);
    /* Nothing to choose: no radios, no select. */
    await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument();
  },
};

const UNDER_WAY: FlowChoiceLocked = { name: 'Build in Development', steps: ['Design (BESA)', 'Development'], state: 'in-progress', at: 1, status: 'In Progress' };

/** Editing an AV already on its flow: where the flow is now, read-only. Paused, stopped and completed say so on the selected step. */
export const LockedUnderWay: Story = {
  name: 'Locked: under way',
  parameters: { frame: 'none' },
  args: {
    variant: 'card',
    domain: 'Development',
    locked: UNDER_WAY,
  },
  render: (args) => (
    <div className="flex max-w-sm flex-col gap-4 bg-surface-canvas p-6">
      <FlowChoice {...args} />
      <FlowChoice {...args} label="Flow (paused)" locked={{ ...UNDER_WAY, state: 'paused', status: undefined }} />
      <FlowChoice {...args} label="Flow (stopped)" locked={{ ...UNDER_WAY, state: 'stopped', status: undefined }} />
      <FlowChoice {...args} label="Flow (completed)" locked={{ ...UNDER_WAY, state: 'completed', at: undefined, status: undefined }} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('region', { name: 'Flow' })).toHaveTextContent('Development, now here: In Progress');
    await expect(canvas.getByRole('region', { name: 'Flow (paused)' })).toHaveTextContent('Development, paused here: Backlog');
    await expect(canvas.getByRole('region', { name: 'Flow (stopped)' })).toHaveTextContent('Development, stopped here: Rejected');
    await expect(canvas.getByRole('region', { name: 'Flow (completed)' })).toHaveTextContent('Development, finished here: Completed');
    await expect(canvas.getByRole('region', { name: 'Flow' })).toHaveTextContent('A flow can’t be changed when editing.');
  },
};

/** Every colour is a semantic token, so the dark theme comes for free via `.dark`. */
export const LightAndDark: Story = {
  name: 'Light and dark',
  parameters: { frame: 'none' },
  render: () => (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="bg-surface-canvas p-6">
        <Choice variant="card" label="Flow (light)" domain="Product" flows={FLOWS} start={{ mode: 'flow', flowId: 'p-dev-qa-p' }} />
      </div>
      <div className="dark bg-surface-canvas p-6">
        <Choice variant="card" label="Flow (dark)" domain="Product" flows={FLOWS} start={{ mode: 'flow', flowId: 'p-dev-qa-p' }} />
      </div>
    </div>
  ),
};
