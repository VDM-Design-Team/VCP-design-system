import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { toHandoffFlowSteps } from '../../lib/handoff-flow-route';
import { HandoffFlowStepsEditor, type HandoffFlowStep, type HandoffFlowStepsEditorProps } from './HandoffFlowStepsEditor';

const DOMAINS = ['Product', 'Development', 'Content', 'Governance', 'Partners', 'Quality Assurance'];
/** Each domain's own stages after In Progress, as VCP's boards have them. */
const DOMAIN_STAGES = {
  Development: ['For review', 'For QA', 'In QA', 'Ready for deploy', 'Confirmed prod'],
  'Product': ['In design', 'Design review'],
};
const ADMIN_HINT = 'You can customize the steps in Development, your domain.';
const steps = (...domains: string[]): HandoffFlowStep[] => domains.map((domain, i) => ({ id: `s${i}-${domain}`, domain }));
const everyStep = () => true;
const developmentOnly = (d: string) => d === 'Development';

/** What a page does: it owns the steps and takes each change. */
function Editor({ initial, ...props }: Omit<HandoffFlowStepsEditorProps, 'steps' | 'onChange'> & { initial: HandoffFlowStep[] }) {
  const [value, setValue] = React.useState(initial);
  return <HandoffFlowStepsEditor {...props} steps={value} onChange={setValue} />;
}

const meta = {
  title: 'Components/Forms/HandoffFlowStepsEditor',
  component: HandoffFlowStepsEditor,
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
  render: (args) => <Editor {...args} initial={args.steps.length ? (args.steps as HandoffFlowStep[]) : toHandoffFlowSteps()} />,
} satisfies Meta<typeof HandoffFlowStepsEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A new flow: an empty Start and Last step, "First step" and "Last step" until a domain is chosen, and the + between them. */
export const NewFlow: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('combobox', { name: 'First step' })).toHaveDisplayValue('First step');
    await expect(canvas.getByRole('combobox', { name: 'Last step' })).toHaveDisplayValue('Last step');
    await expect(canvas.getByRole('button', { name: 'Add a step before the last step' })).toBeEnabled();
    // Only a first and a last step: a route needs both, so neither can be removed.
    await expect(canvas.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
    // One step after the first: nothing to reorder, so no grip.
    await expect(canvas.queryByRole('button', { name: /^Move/ })).not.toBeInTheDocument();
  },
};

/** Product, then Development, then Quality Assurance. The route starts where the work starts, not where the flow is assigned. */
export const Chosen: Story = { args: { steps: steps('Product', 'Development', 'Quality Assurance') } };

/** The same domain at Start and Last, with a step between: allowed. */
export const StartAndLastTheSame: Story = { args: { steps: steps('Development', 'Quality Assurance', 'Development') } };

/**
 * Read-only, as Edit Flow shows a flow AVs use (decided 7 Dec 2026): the route as numbered domains, no lists, grips,
 * Customize, ✕ or +. The caller says why in `notice`.
 */
export const ReadOnly: Story = {
  args: {
    steps: steps('Development', 'Quality Assurance', 'Development'),
    canCustomize: () => true,
    readOnly: true,
    notice: (
      <p className="m-0 rounded-md bg-surface-neutral-faint p-3 text-body-sm-regular text-text-secondary">
        It’s in use on 3 AVs, so its steps can’t change. To change them, remove those AVs from the flow first.
      </p>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('The work goes through these domains in order.')).toBeInTheDocument();
    await expect(canvas.queryAllByRole('combobox')).toHaveLength(0);
    await expect(canvas.queryAllByRole('button')).toHaveLength(0);
    await expect(canvas.getAllByRole('listitem').map((li) => li.lastElementChild?.textContent)).toEqual([
      'Step 1: Development',
      'Step 2: Quality Assurance',
      'Step 3: Development',
    ]);
  },
};

/** Handoff Flows is off in Quality Assurance and Marketing is inactive, for the stories below. */
const PRODUCT_DOMAINS = ['Product', 'Development', 'Quality Assurance', 'Marketing'];
const BLOCKED = { 'Quality Assurance': 'flows-off', Marketing: 'inactive' } as const;

/**
 * Domains that can't take new AVs (designed 7 Dec 2026): listed, not choosable, the reason in brackets. The step already
 * on Quality Assurance says so in the warning colour; with two steps it can't be removed, so it says to choose another
 * domain. A warning, not an error: nothing is invalid.
 */
export const UnavailableDomains: Story = {
  args: { domains: PRODUCT_DOMAINS, unavailableDomains: BLOCKED, steps: steps('Product', 'Quality Assurance'), canCustomize: everyStep },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const last = canvas.getByRole('combobox', { name: 'Last step' });
    await expect(last).toHaveDisplayValue('Quality Assurance (Handoff Flows is off)');
    await expect(last).not.toHaveAttribute('aria-invalid');
    await expect(last).toHaveAccessibleDescription(
      'Handoff Flows is off in Quality Assurance. While this step is here, the flow can’t take new AVs. Choose another domain.',
    );
    const options = Array.from(canvas.getByRole('combobox', { name: 'First step' }).querySelectorAll('option'));
    await expect(options.filter((o) => o.disabled && !o.hidden).map((o) => o.textContent)).toEqual([
      'Quality Assurance (Handoff Flows is off)',
      'Marketing (inactive)',
    ]);
    await userEvent.selectOptions(last, 'Development');
    /* The warning cleared without rebuilding the select: the same element, still focused. */
    await expect(last).toBeInTheDocument();
    await expect(last).toHaveFocus();
    await expect(last).not.toHaveAccessibleDescription(/Handoff Flows is off/);
  },
};

/** A step on an inactive domain that can be removed: the warning says so. */
export const UnavailableStepRemovable: Story = {
  args: { domains: PRODUCT_DOMAINS, unavailableDomains: BLOCKED, steps: steps('Product', 'Marketing', 'Product') },
  play: async ({ canvasElement }) => {
    const step = within(canvasElement).getByRole('combobox', { name: 'Step 2' });
    await expect(step).toHaveAccessibleDescription(
      'Marketing is inactive. While this step is here, the flow can’t take new AVs. Choose another domain, or remove the step.',
    );
  },
};

/**
 * A Super Admin customizes every step. Development leaves out For QA and In QA: an AV there goes from For review straight to
 * Ready for deploy. Completed can't be left out. Closed again, the step says what it left out.
 */
export const SuperAdminCustomizes: Story = {
  args: { steps: steps('Product', 'Development'), canCustomize: everyStep },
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
    /* Not written under the boxes any more (8 Dec 2026), still heard. */
    await expect(completed).toHaveAccessibleDescription('Completed always stays: the step ends there.');
    /* The heading and the boxes, nothing else: no "Untick…" line, no route of the stages kept. */
    await expect(within(stages).queryByText(/Untick/)).not.toBeInTheDocument();
    await expect(within(stages).queryByRole('list')).not.toBeInTheDocument();

    await userEvent.click(within(stages).getByRole('checkbox', { name: 'For QA' }));
    await userEvent.click(within(stages).getByRole('checkbox', { name: 'In QA' }));
    await expect(within(stages).getByRole('checkbox', { name: 'For QA' })).not.toBeChecked();

    await userEvent.click(customize);
    await expect(canvas.queryByRole('group')).not.toBeInTheDocument();
    await expect(canvas.getByText('2 stages left out:')).toBeInTheDocument();
    await waitFor(() => expect(customize).toHaveFocus());
  },
};

/** The Start step has Draft too: an AV is drafted where its flow starts. */
export const StartStepHasDraft: Story = {
  args: { steps: steps('Product', 'Development'), canCustomize: everyStep },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Customize the stages of first step, Product' }));
    const stages = canvas.getByRole('group', { name: 'Stages in Product at this step' });
    await expect(within(stages).getByRole('checkbox', { name: 'Draft' })).toBeChecked();
    await expect(within(stages).getByRole('checkbox', { name: 'Design review' })).toBeEnabled();
  },
};

/** A step that already leaves stages out, closed: what it keeps, in order. */
export const Customized: Story = {
  args: {
    steps: [
      { id: 'a', domain: 'Product' },
      { id: 'b', domain: 'Development', skip: ['For QA', 'In QA'] },
    ],
    canCustomize: everyStep,
  },
};

/**
 * An Admin of Development customizes only the steps in Development. Product's **Customize** stays, inert, and points to
 * why; a step with no domain yet has nothing to customize.
 */
export const AdminCustomizesOwnDomain: Story = {
  args: {
    steps: steps('Product', '', 'Development'),
    canCustomize: developmentOnly,
    customizeHint: ADMIN_HINT,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const design = canvas.getByRole('button', { name: 'Customize the stages of first step, Product' });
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
 * An Admin's flow starts in their own domain (`lockedStart`, decided 8 Dec 2026): the first step is Development, set and
 * locked, "Your domain", with no list. They can still customize it. The hint about other domains' steps waits until
 * one is there: here, once the Last step is Quality Assurance.
 */
export const LockedStart: Story = {
  args: {
    steps: steps('Development', ''),
    canCustomize: developmentOnly,
    customizeHint: ADMIN_HINT,
    lockedStart: { note: 'Your domain' },
    description: 'It starts in Development, your domain. A domain can come back later, never twice in a row.',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('combobox', { name: 'First step' })).not.toBeInTheDocument();
    await expect(canvas.getByText('Your domain')).toBeInTheDocument();
    await expect(canvas.queryByText(ADMIN_HINT)).not.toBeInTheDocument();
    /* Its own step: Customize opens. */
    await userEvent.click(canvas.getByRole('button', { name: 'Customize the stages of first step, Development' }));
    await expect(canvas.getByRole('group', { name: 'Stages in Development at this step' })).toBeInTheDocument();
    await userEvent.selectOptions(canvas.getByRole('combobox', { name: 'Last step' }), 'Quality Assurance');
    await expect(canvas.getByText(ADMIN_HINT)).toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: 'Customize the stages of last step, Quality Assurance' })).toHaveAccessibleDescription(ADMIN_HINT);
  },
};

/**
 * A Super Admin's flow for several domains (draft A, decided 8 Dec 2026): the first step stands for each of them, so it
 * says "Each assigned domain" (`lockedStart.label`), has no domain of its own, and its Customize is inert, described by
 * the hint under the steps: each domain's copy sets its own. The other steps work as ever.
 */
export const EachAssignedDomain: Story = {
  args: {
    steps: steps('', 'Development'),
    canCustomize: everyStep,
    lockedStart: { label: 'Each assigned domain', hint: 'Step 1’s stages are set in each domain’s copy, once it’s added.' },
    description: 'Each domain’s flow starts in that domain. A domain can come back later, never twice in a row.',
    showErrors: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('First step:', { exact: false }).closest('div')).toHaveTextContent('First step: Each assigned domain, can’t be changed');
    /* No domain of its own, and no error for it, even once a save was tried. */
    await expect(canvas.queryByText('Choose the domain this flow starts at.')).not.toBeInTheDocument();
    const first = canvas.getByRole('button', { name: 'Customize the stages of first step, Each assigned domain' });
    await expect(first).toHaveAttribute('aria-disabled', 'true');
    await expect(first).not.toHaveAttribute('aria-expanded');
    await expect(first).toHaveAccessibleDescription('Step 1’s stages are set in each domain’s copy, once it’s added.');
    await expect(canvas.queryByRole('group', { name: /^Stages in/ })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: 'Customize the stages of last step, Development' }));
    await expect(canvas.getByRole('group', { name: 'Stages in Development at this step' })).toBeInTheDocument();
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
  args: { steps: steps('Product', 'Development') },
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

/**
 * The Last step can be removed too (decided 2 Dec 2026): the step before it becomes the Last step, and says so. Focus
 * goes to the new Last step's ✕, else, with only two steps left, to the **+**.
 */
export const RemoveLastStep: Story = {
  args: { steps: steps('Product', 'Development', 'Content', 'Quality Assurance') },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const status = canvas.getByRole('status');
    await userEvent.click(canvas.getByRole('button', { name: 'Remove last step, Quality Assurance' }));
    await expect(status).toHaveTextContent('Last step, Quality Assurance, removed. Content is the last step now.');
    await expect(order(canvas)).toEqual(['Product', 'Development', 'Content']);
    await expect(canvas.getByRole('combobox', { name: 'Last step' })).toHaveValue('Content');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Remove last step, Content' })).toHaveFocus());

    // Two steps left: no ✕ and no grip, and focus goes to the +.
    await userEvent.keyboard('{Enter}');
    await expect(status).toHaveTextContent('Last step, Content, removed. Development is the last step now.');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Add a step before the last step' })).toHaveFocus());
    await expect(canvas.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: /^Move/ })).not.toBeInTheDocument();
  },
};

const order = (canvas: ReturnType<typeof within>) =>
  canvas.getAllByRole('combobox').map((select: HTMLElement) => (select as HTMLSelectElement).value);

/**
 * Reordering with the keyboard (decided 2 Dec 2026): every step but the first has a grip. An arrow key alone does
 * nothing; Space picks the step up, ↑ / ↓ move it (never above the first step), Space drops it, and only then does
 * `onChange` hear of it. Escape puts it back. Focus stays on the grip, and each move is announced.
 */
export const ReorderByKeyboard: Story = {
  args: { steps: steps('Product', 'Development', 'Content', 'Quality Assurance') },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const status = canvas.getByRole('status');
    // The first step never moves.
    await expect(canvas.queryByRole('button', { name: /^Move first step/ })).not.toBeInTheDocument();
    const grip = canvas.getByRole('button', { name: 'Move step 2, Development' });
    grip.focus();

    // Not picked up: an arrow key moves nothing.
    await userEvent.keyboard('{ArrowDown}');
    await expect(order(canvas)).toEqual(['Product', 'Development', 'Content', 'Quality Assurance']);

    await userEvent.keyboard(' ');
    await expect(grip).toHaveAttribute('aria-pressed', 'true');
    await expect(status).toHaveTextContent('Development picked up, at step 2.');
    // Nothing goes above the first step.
    await userEvent.keyboard('{ArrowUp}');
    await expect(order(canvas)).toEqual(['Product', 'Development', 'Content', 'Quality Assurance']);
    await userEvent.keyboard('{ArrowDown}');
    await expect(order(canvas)).toEqual(['Product', 'Content', 'Development', 'Quality Assurance']);
    await expect(status).toHaveTextContent('Development moved to step 3.');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Move step 3, Development' })).toHaveFocus());

    // Escape puts it back.
    await userEvent.keyboard('{Escape}');
    await expect(order(canvas)).toEqual(['Product', 'Development', 'Content', 'Quality Assurance']);
    await expect(status).toHaveTextContent('Move cancelled. Development is back at step 2.');

    // To the end: it is the Last step now.
    await userEvent.keyboard(' {ArrowDown}{ArrowDown} ');
    await expect(status).toHaveTextContent('Development dropped at the last step.');
    await expect(order(canvas)).toEqual(['Product', 'Content', 'Quality Assurance', 'Development']);
    await expect(canvas.getByRole('combobox', { name: 'Last step' })).toHaveValue('Development');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Move last step, Development' })).toHaveFocus());
  },
};

/** Fires the drag events a pointer would, on `from`'s grip and onto `to`'s step. */
async function dragStep(canvas: ReturnType<typeof within>, from: string, to: HTMLElement) {
  const grip = canvas.getByRole('button', { name: from });
  const data = new DataTransfer();
  grip.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: data }));
  await waitFor(() => expect(grip.parentElement).toHaveClass('bg-surface-neutral-subtle'));
  const li = to.closest('li')!;
  li.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data }));
  li.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }));
  grip.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: data }));
}

/**
 * Reordering with the pointer: drag a step's grip onto another step and it takes that place; the row follows the
 * pointer. Dropping on the first step does nothing.
 */
export const ReorderByDragging: Story = {
  args: { steps: steps('Product', 'Development', 'Content', 'Quality Assurance') },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await dragStep(canvas, 'Move last step, Quality Assurance', canvas.getByRole('combobox', { name: 'Step 2' }));
    await expect(order(canvas)).toEqual(['Product', 'Quality Assurance', 'Development', 'Content']);
    await expect(canvas.getByRole('status')).toHaveTextContent('Quality Assurance moved to step 2.');

    // The first step is no place to drop.
    await dragStep(canvas, 'Move step 3, Development', canvas.getByRole('combobox', { name: 'First step' }));
    await expect(order(canvas)).toEqual(['Product', 'Quality Assurance', 'Development', 'Content']);
  },
};

/** A long route: every step keeps its controls, and the list grows down. */
export const LongRoute: Story = {
  args: {
    steps: steps('Product', 'Development', 'Content', 'Governance', 'Partners', 'Quality Assurance', 'Development'),
    canCustomize: everyStep,
  },
};

/** While a save is in flight nothing can change. */
export const Disabled: Story = { args: { steps: steps('Product', 'Development'), canCustomize: everyStep, disabled: true } };

/** Every colour is a semantic token, so the dark theme comes for free via `.dark`. */
export const LightAndDark: Story = {
  name: 'Light and dark',
  parameters: { frame: 'none' },
  render: () => {
    const initial = (): HandoffFlowStep[] => [
      { id: 'a', domain: 'Product' },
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
