import type { Meta, StoryObj } from '@storybook/react-vite';
import { StatusTag, AV_STATUSES } from './StatusTag';

const meta = {
  title: 'Components/Display/StatusTag',
  component: StatusTag,
  parameters: {
    docs: {
      description: {
        component:
          'An Added Value’s status as a tag — a component composing `Tag`, and the owner ' +
          'of VCP’s status vocabulary and its status → treatment mapping. **The vocabulary is ' +
          'open.** The ten spine statuses are fixed and each keeps its own fill, measured off ' +
          'the Figma `Status_Tag_General` set. Domain steps — anything a domain defines in its ' +
          'own chain, Product and Development being the two defined today — are passed as ' +
          '`custom` and all wear one treatment, because this component knows nothing about a ' +
          'step it did not define. Not clickable by design: changing status is the options ' +
          'dropdown’s job.',
      },
    },
  },
  /* A default so individual stories need only `render`. The props are a
     discriminated union (`status` xor `custom`), and without a default that
     satisfies one branch, TypeScript demands `args` on every story. */
  args: { status: 'Draft' },
  argTypes: {
    size: { control: 'radio', options: ['sm', 'md'] },
  },
} satisfies Meta<typeof StatusTag>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The spine: ten fixed statuses, each with the fill the design gives it. */
export const SpineStatuses: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {AV_STATUSES.map((status) => (
        <StatusTag key={status} status={status} />
      ))}
    </div>
  ),
};

/**
 * Domain steps. Every one of these is `custom`, so every one wears the same
 * blue tonal — whatever the domain calls it and whatever phase it represents.
 */
export const DomainSteps: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-28 text-label-sm-medium text-text-secondary">Product</span>
        {['Design review'].map((label) => (
          <StatusTag key={label} custom={label} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-28 text-label-sm-medium text-text-secondary">Development</span>
        {['For review', 'For QA', 'In QA', 'Ready for deploy', 'Confirmed prod'].map((label) => (
          <StatusTag key={label} custom={label} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-28 text-label-sm-medium text-text-secondary">Governance</span>
        {['Awaiting legal', 'Risk signed off'].map((label) => (
          <StatusTag key={label} custom={label} />
        ))}
      </div>
    </div>
  ),
};

/**
 * A whole AV lifecycle in order: spine, then the domain's middle, then spine
 * again. The colour change is the useful signal — it says which half of the
 * flow you are looking at.
 */
export const OneAVsJourney: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <StatusTag status="Draft" />
      <StatusTag status="Pending" />
      <StatusTag status="Accepted" />
      <StatusTag status="In Progress" />
      <StatusTag custom="For QA" />
      <StatusTag custom="Confirmed prod" />
      <StatusTag status="Completed" />
    </div>
  ),
};

/** Both sizes, on a spine status and a domain step. */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      {(['sm', 'md'] as const).map((size) => (
        <div key={size} className="flex items-center gap-2">
          <span className="w-8 text-label-sm-medium text-text-secondary">{size}</span>
          <StatusTag size={size} status="Pending" />
          <StatusTag size={size} custom="Awaiting legal" />
        </div>
      ))}
    </div>
  ),
};

/**
 * `Review` is drawn twice. Tonal is the label style — what everyone else sees.
 * Filled is the button style, for the reviewer: the AV's initiator, or an admin
 * of its domain. Same status, different viewer.
 */
export const ReviewHasTwoStyles: Story = {
  render: () => (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <span className="w-40 text-label-sm-medium text-text-secondary">Everyone else sees</span>
        <StatusTag status="Review" />
      </div>
      <div className="flex items-center gap-3">
        <span className="w-40 text-label-sm-medium text-text-secondary">The reviewer sees</span>
        <StatusTag status="Review" actionable />
      </div>
    </div>
  ),
};

/**
 * `actionable` on any other status is a no-op — the design draws one
 * treatment for each of them, and this component will not invent a second.
 */
export const ActionableIsReviewOnlyToday: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <StatusTag status="Pending" actionable />
      <StatusTag status="Rejected" actionable />
      <StatusTag custom="For QA" actionable />
    </div>
  ),
};

/** Every fill is a token, so dark comes free. */
export const LightAndDark: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => (
    <div className="grid grid-cols-2">
      {[false, true].map((isDark) => (
        <div key={String(isDark)} className={isDark ? 'dark' : undefined}>
          <div className="flex min-h-48 flex-col gap-2 bg-surface-canvas p-8">
            {AV_STATUSES.map((status) => (
              <StatusTag key={status} status={status} className="self-start" />
            ))}
            <StatusTag custom="Awaiting legal" className="self-start" />
          </div>
        </div>
      ))}
    </div>
  ),
};
