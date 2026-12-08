import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { HandoffFlowChoice, initialHandoffFlowChoice, type HandoffFlowChoiceLocked, type HandoffFlowChoiceProps, type HandoffFlowChoiceValue } from './HandoffFlowChoice';

const FLOWS = [
  { id: 'p-dev', name: 'Build in Development', steps: ['Product', 'Development'] },
  { id: 'p-dev-qa-p', name: 'Build, test, then final review', steps: ['Product', 'Development', 'Quality Assurance', 'Product'] },
];
const ALI = { flowId: 'p-dev', name: 'Build in Development', by: 'Ali H.' };

/** What a page does: it holds the choice, starting from the initiator's. */
function Choice({ start, ...props }: Omit<HandoffFlowChoiceProps, 'value' | 'onChange'> & { start?: HandoffFlowChoiceValue }) {
  const [value, setValue] = React.useState<HandoffFlowChoiceValue>(start ?? initialHandoffFlowChoice(props.suggested));
  return <HandoffFlowChoice {...props} value={value} onChange={setValue} />;
}

const meta = {
  title: 'Components/Forms/HandoffFlowChoice',
  component: HandoffFlowChoice,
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
} satisfies Meta<typeof HandoffFlowChoice>;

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
  args: { suggested: ALI, value: initialHandoffFlowChoice(ALI) },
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
export const Loading: Story = { args: { status: 'loading', suggested: ALI, value: initialHandoffFlowChoice(ALI) } };

/** The flows couldn't load: Retry, or keep it in Product. No flow can be confirmed meanwhile. */
export const Failed: Story = { args: { status: 'error', onRetry: () => {}, suggested: ALI, value: initialHandoffFlowChoice(ALI) } };

/** Product's flows (VCP Pages - Flows, 03): Handoff Flows is off in Quality Assurance, and Marketing is inactive. */
const PRODUCT_FLOWS = [
  { id: 'p-dev', name: 'Build in Development', steps: ['Product', 'Development'] },
  { id: 'p-dqp', name: 'Build, test, then final review', steps: ['Product', 'Development', 'Quality Assurance', 'Product'] },
  { id: 'p-mkt', name: 'Marketing first', steps: ['Product', 'Marketing', 'Product'] },
];
const BLOCKED = { 'Quality Assurance': 'flows-off', Marketing: 'inactive' } as const;
const flowOptions = (canvas: ReturnType<typeof within>): HTMLOptionElement[] =>
  Array.from((canvas.getByRole('combobox', { name: /^Which flow/ }) as HTMLSelectElement).options).filter((o) => !o.hidden);

/**
 * Flows that can't take new AVs (designed 7 Dec 2026, Figma 03a): listed, not choosable, "(can't take new AVs)" and no
 * reason, as an initiator doesn't see domain settings. The one that can is chosen as usual.
 */
export const CantTakeNewAVs: Story = {
  args: { flows: PRODUCT_FLOWS, unavailableDomains: BLOCKED, value: { mode: 'flow', flowId: 'p-dev' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(flowOptions(canvas).map((o) => [o.textContent, o.disabled])).toEqual([
      ['Build in Development', false],
      ['Build, test, then final review (can’t take new AVs)', true],
      ['Marketing first (can’t take new AVs)', true],
    ]);
    await expect(canvas.getByRole('list', { name: 'Route of Build in Development' })).toBeInTheDocument();
    await expect(canvas.getByRole('combobox', { name: /^Which flow/ })).not.toHaveAttribute('aria-invalid');
  },
};

/** None of the domain's flows can take new AVs (Figma 03b): "Send it through a flow" is off, and one line says why. */
export const NoneCanTakeNewAVs: Story = {
  args: { flows: PRODUCT_FLOWS.slice(1), unavailableDomains: BLOCKED },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('radio', { name: 'Keep it in Product' })).toBeChecked();
    await expect(canvas.getByRole('radio', { name: 'Send it through a flow' })).toBeDisabled();
    await expect(canvas.getByText('None of Product’s flows can take new AVs right now, so it stays in Product.')).toBeInTheDocument();
  },
};

/**
 * A Draft's flow that has stopped taking new AVs since it was chosen: the error shows at once, with the reason, and the
 * route doesn't.
 */
export const ChosenFlowCantTakeNewAVs: Story = {
  args: { flows: PRODUCT_FLOWS, unavailableDomains: BLOCKED, value: { mode: 'flow', flowId: 'p-dqp' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole('combobox', { name: /^Which flow/ });
    await expect(select).toHaveDisplayValue('Build, test, then final review (can’t take new AVs)');
    await expect(select).toHaveAttribute('aria-invalid', 'true');
    await expect(select).toHaveAccessibleDescription(
      'Build, test, then final review can’t take new AVs: Handoff Flows is off in Quality Assurance. Choose another flow, or keep it in Product.',
    );
    await expect(canvas.queryByRole('list', { name: /^Route of/ })).not.toBeInTheDocument();
  },
};

/** The chosen flow can't take new AVs, and no other flow can either: the error's way out is keeping it in Product. */
export const ChosenFlowNoOtherCan: Story = {
  args: { flows: PRODUCT_FLOWS.slice(1), unavailableDomains: BLOCKED, value: { mode: 'flow', flowId: 'p-mkt' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox', { name: /^Which flow/ })).toHaveAccessibleDescription(
      'Marketing first can’t take new AVs: Marketing is inactive. Keep it in Product.',
    );
    /* Chosen, so the answer stays on until the person moves off it; the "none can" line waits until then. */
    await expect(canvas.getByRole('radio', { name: 'Send it through a flow' })).toBeEnabled();
    await expect(canvas.queryByText(/None of Product’s flows/)).not.toBeInTheDocument();
  },
};

/** Choosing another flow clears the error at once, focus stays on the select, and the new route shows. */
export const ChoosingAnotherFlowClearsTheError: Story = {
  args: { flows: PRODUCT_FLOWS, unavailableDomains: BLOCKED, value: { mode: 'flow', flowId: 'p-dqp' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const select = canvas.getByRole('combobox', { name: /^Which flow/ });
    await userEvent.selectOptions(select, 'p-dev');
    await expect(select).toHaveFocus();
    await expect(select).not.toHaveAttribute('aria-invalid');
    await expect(canvas.getByRole('list', { name: 'Route of Build in Development' })).toBeInTheDocument();
  },
};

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
    domain: 'Product',
    locked: { name: 'Build in Development', steps: ['Product', 'Development'], state: 'proposed' },
  },
  render: (args) => (
    <div className="max-w-sm bg-surface-canvas p-6">
      <HandoffFlowChoice {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const card = canvas.getByRole('region', { name: 'Flow' });
    const steps = within(within(card).getByRole('list', { name: 'Route of Build in Development' })).getAllByRole('listitem');
    await expect(steps[0]).toHaveTextContent('Product, now here: Pending');
    await expect(card).toHaveTextContent(/A flow can’t be changed when editing\.$/);
    /* Nothing to choose: no radios, no select. */
    await expect(canvas.queryByRole('radio')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('combobox')).not.toBeInTheDocument();
  },
};

const UNDER_WAY: HandoffFlowChoiceLocked = { name: 'Build in Development', steps: ['Product', 'Development'], state: 'in-progress', at: 1, status: 'In Progress' };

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
      <HandoffFlowChoice {...args} />
      <HandoffFlowChoice {...args} label="Flow (paused)" locked={{ ...UNDER_WAY, state: 'paused', status: undefined }} />
      <HandoffFlowChoice {...args} label="Flow (stopped)" locked={{ ...UNDER_WAY, state: 'stopped', status: undefined }} />
      <HandoffFlowChoice {...args} label="Flow (completed)" locked={{ ...UNDER_WAY, state: 'completed', at: undefined, status: undefined }} />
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
