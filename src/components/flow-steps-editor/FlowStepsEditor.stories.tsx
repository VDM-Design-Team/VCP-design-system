import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { FlowStepsEditor, type FlowStep, type FlowStepsEditorProps } from './FlowStepsEditor';

const DOMAINS = ['Besa Digital Funnels', 'Content', 'Development', 'Governance', 'Partners', 'Product', 'Quality Assurance'];
const steps = (...domains: string[]): FlowStep[] => domains.map((domain, i) => ({ id: `s${i}-${domain}`, domain }));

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
          'The steps of a flow’s route: the owner locked as step 1, then domains that move up, move down and come out, and a row to add the next. ' +
          'V2’s rules are kept: at least two steps, a domain may come back but never twice in a row. Nothing is fixed silently.',
      },
    },
  },
  decorators: [
    /* The frame steps aside for a story that lays itself out (`frame: 'none'`). */
    (Story, { parameters }) =>
      parameters.frame === 'none' ? (
        <Story />
      ) : (
        <div className="max-w-md bg-surface-elevated p-6">
          <Story />
        </div>
      ),
  ],
  args: { owner: 'Product', steps: [], onChange: () => {}, domains: DOMAINS },
  render: (args) => <Editor {...args} initial={args.steps as FlowStep[]} />,
} satisfies Meta<typeof FlowStepsEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The shortest valid route: the owner, then one more domain. */
export const Default: Story = { args: { steps: steps('Development') } };

/** Out to Development and Quality Assurance, then back to Product for the final review: a return visit is allowed. */
export const ReturnVisit: Story = { args: { steps: steps('Development', 'Quality Assurance', 'Product') } };

/**
 * A move put Development right after itself. Both steps stay where they were put, the second says why, and nothing else
 * in the route changes.
 */
export const TwiceInARow: Story = {
  args: { steps: steps('Development', 'Development', 'Product') },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const message = canvas.getByText('Development comes twice in a row. Move or remove one.');
    await expect(message).toBeInTheDocument();
    // The message is read with the step's buttons, whichever has focus.
    const removes = canvas.getAllByRole('button', { name: 'Remove Development' });
    await expect(removes[1]).toHaveAccessibleDescription('Development comes twice in a row. Move or remove one.');
    await expect(removes[0]).not.toHaveAccessibleDescription(expect.stringContaining('twice in a row'));
  },
};

/** A save was tried with only the owner: the editor says what is missing. An editor that has just opened says nothing. */
export const NeedsASecondStep: Story = {
  args: { steps: [], showRequired: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent('Add at least one domain after Product.');
  },
};

/** The Super Admin's bulk Add: step 1 is each selected starting domain, so it is not one name. */
export const EachStartingDomain: Story = {
  args: { owner: '', ownerLabel: 'Each starting domain', hint: 'Every starting domain you choose gets its own flow with these steps.', steps: steps('Development') },
};

/** A long route: every step keeps its controls, and the list grows down. */
export const LongRoute: Story = {
  args: { steps: steps('Development', 'Content', 'Besa Digital Funnels', 'Governance', 'Partners', 'Product', 'Quality Assurance') },
};

/** Adding: the domain that is already the last step cannot be added again; the new step is announced and focus stays on the list. */
export const Adding: Story = {
  args: { steps: steps('Development') },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole('combobox', { name: 'Domain to add' });
    await expect(within(list).getByRole('option', { name: 'Development (already the last step)' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Add step' })).toBeDisabled();
    await userEvent.selectOptions(list, 'Product');
    await userEvent.click(canvas.getByRole('button', { name: 'Add step' }));
    await expect(canvas.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringContaining('Product'),
      expect.stringContaining('Development'),
      expect.stringContaining('Product'),
    ]);
    await expect(canvas.getByRole('status')).toHaveTextContent('Product added as step 3.');
    await waitFor(() => expect(list).toHaveFocus());
  },
};

/**
 * The keyboard path. Moving a step up keeps focus on it; at the top its Up arrow is disabled, so focus moves to its Down
 * arrow. Removing hands focus to the next step's ✕, and from the last step to the add list. Focus never drops.
 */
export const KeyboardAndFocus: Story = {
  args: { steps: steps('Development', 'Content') },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Move Content up' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('Content moved to step 2.');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Move Content down' })).toHaveFocus());

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Move Content up' })).toHaveFocus());

    // Order is now Development, Content. Remove Development: focus goes to Content's ✕.
    await userEvent.click(canvas.getByRole('button', { name: 'Remove Development' }));
    await waitFor(() => expect(canvas.getByRole('button', { name: 'Remove Content' })).toHaveFocus());

    // The last step goes: focus goes to the add list.
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('combobox', { name: 'Domain to add' })).toHaveFocus());
    await expect(canvas.getByText('Owner')).toBeInTheDocument();
  },
};

/** The owner row is fixed: no buttons, a lock and "Owner", and screen readers hear that it can't be moved or removed. */
export const OwnerIsFixed: Story = {
  args: { steps: steps('Development') },
  play: async ({ canvasElement }) => {
    const [ownerRow] = within(canvasElement).getAllByRole('listitem');
    await expect(within(ownerRow).queryByRole('button')).not.toBeInTheDocument();
    await expect(ownerRow).toHaveTextContent('Step 1: ProductOwner, can’t be moved or removed');
  },
};

/** Every colour is a semantic token, so the dark theme comes for free via `.dark`. */
export const LightAndDark: Story = {
  name: 'Light and dark',
  parameters: { frame: 'none' },
  render: () => (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div className="bg-surface-elevated p-6">
        <Editor owner="Product" domains={DOMAINS} initial={steps('Development', 'Development')} label="Steps (light)" />
      </div>
      <div className="dark bg-surface-elevated p-6">
        <Editor owner="Product" domains={DOMAINS} initial={steps('Development', 'Development')} label="Steps (dark)" />
      </div>
    </div>
  ),
};
