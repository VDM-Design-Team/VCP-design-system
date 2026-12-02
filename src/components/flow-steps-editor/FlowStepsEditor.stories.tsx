import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { toFlowSteps } from '../../lib/flow-route';
import { FlowStepsEditor, type FlowStep, type FlowStepsEditorProps } from './FlowStepsEditor';

const DOMAINS = ['Design (BESA)', 'Development', 'Content', 'Governance', 'Partners', 'Quality Assurance'];
/** Each domain's own stages after In Progress, as VCP's boards have them. */
const DOMAIN_STAGES = {
  Development: ['For review', 'For QA', 'In QA', 'Ready for deploy', 'Confirmed prod'],
  'Design (BESA)': ['In design', 'Design review'],
};
const ADMIN_HINT = 'You can customize the steps in Development, your domain.';
const steps = (...domains: string[]): FlowStep[] => domains.map((domain, i) => ({ id: `s${i}-${domain}`, domain }));
const everyStep = () => true;
const developmentOnly = (d: string) => d === 'Development';

/** What a page does: it owns the steps and takes each change. */
function Editor({ initial, ...props }: Omit<FlowStepsEditorProps, 'steps' | 'onChange'> & { initial: FlowStep[] }) {
  const [value, setValue] = React.useState(initial);
  return <FlowStepsEditor {...props} steps={value} onChange={setValue} />;
}

const meta = {
  title: 'Components/Forms/FlowStepsEditor',
  component: FlowStepsEditor,
  parameters: {
    docs: {
      description: {
        component:
          'The **Steps** card of a flow: a Start step and a Last step to choose, a **+** to add steps between them, and **Customize** to leave ' +
          'stages out at a step. A route can start at any domain; a domain can come back later, never twice in a row. Nothing is fixed silently.',
      },
    },
  },
  decorators: [
    /* The frame steps aside for a story that lays itself out (`frame: 'none'`). */
    (Story, { parameters }) =>
      parameters.frame === 'none' ? (
        <Story />
      ) : (
        <div className="max-w-xl bg-surface-elevated p-6">
          <Story />
        </div>
      ),
  ],
  args: { steps: [], onChange: () => {}, domains: DOMAINS, domainStages: DOMAIN_STAGES },
  render: (args) => <Editor {...args} initial={args.steps.length ? (args.steps as FlowStep[]) : toFlowSteps()} />,
} satisfies Meta<typeof FlowStepsEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A new flow: an empty Start and Last step, "First step" and "Last step" until a domain is chosen, and the + between them. */
export const NewFlow: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox', { name: 'First step' })).toHaveDisplayValue('First step');
    await expect(canvas.getByRole('combobox', { name: 'Last step' })).toHaveDisplayValue('Last step');
    await expect(canvas.getByRole('button', { name: 'Add a step before the last step' })).toBeEnabled();
    // Start and Last can't be removed.
    await expect(canvas.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
  },
};

/** Design, then Development, then Quality Assurance. The route starts where the work starts, not where the flow is assigned. */
export const Chosen: Story = { args: { steps: steps('Design (BESA)', 'Development', 'Quality Assurance') } };

/** The same domain at Start and Last, with a step between: allowed. */
export const StartAndLastTheSame: Story = { args: { steps: steps('Development', 'Quality Assurance', 'Development') } };

/**
 * A Super Admin customizes every step. Development leaves out For QA and In QA: an AV there goes from For review straight to
 * Ready for deploy. Completed can't be left out. Closed again, the step says what it left out.
 */
export const SuperAdminCustomizes: Story = {
  args: { steps: steps('Design (BESA)', 'Development'), canCustomize: everyStep },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const customize = canvas.getByRole('button', { name: 'Customize the stages of last step, Development' });
    await expect(customize).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(customize);
    await expect(customize).toHaveAttribute('aria-expanded', 'true');

    const stages = canvas.getByRole('group', { name: 'Stages in Development at this step' });
    const boxes = within(stages).getAllByRole('checkbox');
    await expect(boxes.map((b) => b.getAttribute('aria-label') ?? b.closest('label')?.textContent)).toEqual([
      'Pending',
      'In Progress',
      'For review',
      'For QA',
      'In QA',
      'Ready for deploy',
      'Confirmed prod',
      'Handoff',
      'Completed',
    ]);
    const completed = within(stages).getByRole('checkbox', { name: 'Completed' });
    await expect(completed).toBeDisabled();
    await expect(completed).toBeChecked();
    await expect(completed).toHaveAccessibleDescription('Completed always stays: the step ends there.');

    await userEvent.click(within(stages).getByRole('checkbox', { name: 'For QA' }));
    await userEvent.click(within(stages).getByRole('checkbox', { name: 'In QA' }));
    const kept = within(stages).getByRole('list', { name: 'Stages at last step' });
    await expect(kept).not.toHaveTextContent('For QA');

    await userEvent.click(customize);
    await expect(canvas.queryByRole('group')).not.toBeInTheDocument();
    await expect(canvas.getByText('2 stages left out:')).toBeInTheDocument();
    await waitFor(() => expect(customize).toHaveFocus());
  },
};

/** The Start step has Draft too: an AV is drafted where its flow starts. */
export const StartStepHasDraft: Story = {
  args: { steps: steps('Design (BESA)', 'Development'), canCustomize: everyStep },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Customize the stages of first step, Design (BESA)' }));
    const stages = canvas.getByRole('group', { name: 'Stages in Design (BESA) at this step' });
    await expect(within(stages).getByRole('checkbox', { name: 'Draft' })).toBeChecked();
    await expect(within(stages).getByRole('checkbox', { name: 'Design review' })).toBeEnabled();
  },
};

/** A step that already leaves stages out, closed: what it keeps, in order. */
export const Customized: Story = {
  args: {
    steps: [
      { id: 'a', domain: 'Design (BESA)' },
      { id: 'b', domain: 'Development', skip: ['For QA', 'In QA'] },
    ],
    canCustomize: everyStep,
  },
};

/**
 * An Admin of Development customizes only the steps in Development. Design's **Customize** stays, inert, and points to
 * why; a step with no domain yet has nothing to customize.
 */
export const AdminCustomizesOwnDomain: Story = {
  args: {
    steps: steps('Design (BESA)', '', 'Development'),
    canCustomize: developmentOnly,
    customizeHint: ADMIN_HINT,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const design = canvas.getByRole('button', { name: 'Customize the stages of first step, Design (BESA)' });
    await expect(design).toHaveAttribute('aria-disabled', 'true');
    await expect(design).toHaveAccessibleDescription(ADMIN_HINT);
    // Still a tab stop, so the hint is heard; pressing it does nothing.
    design.focus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.queryByRole('group')).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Customize the stages of step 2' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Customize the stages of last step, Development' })).toHaveAttribute('aria-expanded', 'false');
  },
};

/**
 * Development right after Development. The second says why at once, before any save, and offers the way out: a step
 * between them. Choosing another domain for the new step clears it.
 */
export const TwiceInARow: Story = {
  args: { steps: steps('Development', 'Development') },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const message = 'Development comes twice in a row. Choose another domain, or add a step between them.';
    await expect(canvas.getByRole('combobox', { name: 'Last step' })).toHaveAccessibleDescription(message);
    await expect(canvas.getByRole('combobox', { name: 'First step' })).not.toHaveAccessibleDescription(expect.stringContaining('twice'));

    await userEvent.click(canvas.getByRole('button', { name: 'Add a step before the last step' }));
    const added = canvas.getByRole('combobox', { name: 'Step 2' });
    await waitFor(() => expect(added).toHaveFocus());
    await userEvent.selectOptions(added, 'Quality Assurance');
    await expect(canvas.queryByText(message)).not.toBeInTheDocument();
  },
};

/** A save was tried with nothing chosen: each step says what it needs. A card that has just opened says nothing. */
export const MissingAfterSave: Story = {
  args: { steps: steps('', 'Development', ''), showErrors: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox', { name: 'First step' })).toHaveAccessibleDescription('Choose the domain this flow starts at.');
    await expect(canvas.getByRole('combobox', { name: 'Step 2' })).not.toHaveAttribute('aria-invalid');
    await expect(canvas.getByRole('combobox', { name: 'Last step' })).toHaveAccessibleDescription('Choose the domain this flow ends at.');
  },
};

/**
 * The keyboard path. **+** adds a step before the Last step and takes focus to its domain. Removing a step hands focus to
 * the ✕ of the step now in its place, else the one before, else the **+**. Every change is announced. Focus never drops.
 */
export const AddRemoveAndFocus: Story = {
  args: { steps: steps('Design (BESA)', 'Development') },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const add = canvas.getByRole('button', { name: 'Add a step before the last step' });
    await userEvent.click(add);
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'Step 2' })).toHaveFocus());
    await expect(canvas.getByRole('status')).toHaveTextContent('Step 2 added before the last step. Choose its domain.');
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Step 2' }), 'Content');

    await userEvent.click(add);
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Step 3' }), 'Governance');
    await expect(canvas.getByRole('combobox', { name: 'Last step' })).toHaveValue('Development');

    // Step 2 goes: step 3 takes its place, and its ✕ takes focus.
    await userEvent.click(canvas.getByRole('button', { name: 'Remove step 2, Content' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Step 2, Content, removed.');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Remove step 2, Governance' })).toHaveFocus());

    // The last step between goes: focus goes to the +.
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(add).toHaveFocus());
    await expect(canvas.getAllByRole('combobox')).toHaveLength(2);
  },
};

/** A long route: every step keeps its controls, and the list grows down. */
export const LongRoute: Story = {
  args: {
    steps: steps('Design (BESA)', 'Development', 'Content', 'Governance', 'Partners', 'Quality Assurance', 'Development'),
    canCustomize: everyStep,
  },
};

/** While a save is in flight nothing can change. */
export const Disabled: Story = { args: { steps: steps('Design (BESA)', 'Development'), canCustomize: everyStep, disabled: true } };

/** Every colour is a semantic token, so the dark theme comes for free via `.dark`. */
export const LightAndDark: Story = {
  name: 'Light and dark',
  parameters: { frame: 'none' },
  render: () => {
    const initial = (): FlowStep[] => [
      { id: 'a', domain: 'Design (BESA)' },
      { id: 'b', domain: 'Development', skip: ['For QA', 'In QA'] },
      { id: 'c', domain: 'Development' },
    ];
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="bg-surface-elevated p-6">
          <Editor domains={DOMAINS} domainStages={DOMAIN_STAGES} canCustomize={everyStep} initial={initial()} title="Steps (light)" />
        </div>
        <div className="dark bg-surface-elevated p-6">
          <Editor domains={DOMAINS} domainStages={DOMAIN_STAGES} canCustomize={everyStep} initial={initial()} title="Steps (dark)" />
        </div>
      </div>
    );
  },
};
