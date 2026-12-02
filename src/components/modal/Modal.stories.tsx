import * as React from 'react';
import { createPortal } from 'react-dom';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { OVERLAY_DOCS_STORY } from '../../lib/story-docs';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { Modal, ModalCancel, ModalConfirm } from './Modal';
import { aboveModal } from '.';
import { Button } from '../../atoms/button';
import { Field } from '../field';
import { Checkbox } from '../../atoms/checkbox';
import { Input } from '../../atoms/input';
import { Popover } from '../popover';

const meta = {
  title: 'Components/Overlays/Modal',
  component: Modal,
  parameters: {
    layout: 'centered',
    docs: {
      /* Each story in its own frame, or the Docs page stacks every open dialog. */
      story: OVERLAY_DOCS_STORY,
      description: {
        component:
          'A centred dialog over a dimmed backdrop, portalled to `document.body`. ' +
          '**The stories come in two kinds.** The first are already open, so the dialog is what ' +
          'you see and what Chromatic diffs — Escape and backdrop clicks do nothing in those, ' +
          'because `open` is fixed. The second open from a real trigger and carry the ' +
          'interaction tests: the focus trap, Escape, focus returning to the trigger, and the ' +
          'inert background. Between them, every width is covered — `sm` by the destructive ' +
          'confirmation, `md` by Default, `lg` by Long Content, `xl` by Extra Wide.',
      },
    },
  },
  args: {
    /* Open by default: a story that shows a closed dialog shows nothing, and
       Chromatic snapshots nothing. The trigger stories below override this. */
    open: true,
    onClose: () => {},
    title: 'Publish this claim?',
    children: 'Once published, the supplier is notified and the claim can no longer be edited.',
  },
  argTypes: {
    size: { control: 'radio', options: ['sm', 'md', 'lg', 'xl'] },
    role: { control: 'radio', options: ['dialog', 'alertdialog'] },
    dismissible: { control: 'boolean' },
    showClose: { control: 'boolean' },
    open: { control: 'boolean' },
  },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The two actions the plain dialog ends with. */
const ConfirmFooter = ({ onClose }: { onClose: () => void }) => (
  <>
    <ModalCancel onClick={onClose} />
    <ModalConfirm onClick={onClose}>Publish</ModalConfirm>
  </>
);

/**
 * A little page furniture behind the dialog. On an open story it shows the
 * backdrop doing its job; on a trigger story it is what the inertness tests
 * try, and fail, to reach.
 */
function Background({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4">
      {children}
      <p className="max-w-96 text-body-sm-regular text-text-tertiary">
        While the dialog is open this text is inert: it cannot be clicked, it is not in the tab
        order, and screen readers skip it.{' '}
        <a href="#background-link" className="text-text-link-default underline">
          Try tabbing to this link
        </a>{' '}
        — you will not reach it.
      </p>
    </div>
  );
}

/**
 * The trigger the interaction stories open from. It is a real `Button` outside
 * the portal, which is the whole point: focus has to travel into the dialog and
 * back out to this exact element.
 */
function Trigger({
  label,
  children,
}: {
  label: string;
  children: (state: { open: boolean; onClose: () => void }) => React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {label}
      </Button>
      {children({ open, onClose: () => setOpen(false) })}
    </>
  );
}

/** The `<body>` child the story renders inside — what the dialog marks inert. */
function bodyChildOf(el: HTMLElement): HTMLElement {
  let node: HTMLElement = el;
  while (node.parentElement && node.parentElement !== document.body) node = node.parentElement;
  return node;
}

/* ---------------------------------------------------------------------------
 * Open by default. What the dialog looks like, and what Chromatic diffs.
 * ------------------------------------------------------------------------- */

/**
 * Storybook-only switches — **not Modal props**. The component never hears about
 * them: the story turns them into a real `description` / `footer`, or their
 * absence. A Modal shows an optional part by being given it, so there is nothing
 * to switch off on the component itself.
 */
type PlaygroundArgs = React.ComponentProps<typeof Modal> & {
  withDescription?: boolean;
  withFooter?: boolean;
};

/**
 * Title, description, body and a footer of actions — the plainest useful dialog,
 * at the default `md` width, over some page content so the backdrop's dim is
 * visible. The `description` and `footer` controls show and hide those parts.
 */
export const Default: StoryObj<PlaygroundArgs> = {
  args: {
    withDescription: true,
    withFooter: true,
    description: 'This cannot be undone from the supplier portal.',
  },
  argTypes: {
    withDescription: {
      control: 'boolean',
      name: 'description',
      table: { disable: true },
    },
    withFooter: {
      control: 'boolean',
      name: 'footer',
      table: { disable: true },
    },
  },
  render: (storyArgs: PlaygroundArgs) => {
    const { withDescription, withFooter, description, ...args } = storyArgs;
    return (
      <Background>
        <Modal
          {...args}
          description={withDescription ? description : undefined}
          footer={withFooter ? <ConfirmFooter onClose={args.onClose} /> : undefined}
        />
      </Background>
    );
  },
};

/**
 * An optional part that is empty renders nothing. A blank `description` or
 * `footer` (an empty string, `false`) leaves no empty caption or action row
 * holding space, so the title sits straight over the body.
 */
export const EmptyPartsRenderNothing: Story = {
  args: { title: 'Nothing optional', description: '', footer: false },
  play: async () => {
    const dialog = await screen.findByRole('dialog');
    await expect(dialog.querySelector('p[id$="description"]')).toBeNull();
    await expect(dialog.querySelector('footer')).toBeNull();
    /* No description means nothing for aria-describedby to point at. */
    await expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    /* The gap under the header is the same 12 with a text body and no caption. */
    const head = dialog.querySelector('header') as HTMLElement;
    const body = head.nextElementSibling as HTMLElement;
    await expect(
      parseFloat(getComputedStyle(head).paddingBottom) + parseFloat(getComputedStyle(body).paddingTop),
    ).toBe(12);
  },
};

/**
 * The gap under the header is one fixed 12, whatever the body opens with — a
 * control here, running text in Default. (It is the header's 8 plus the body's own
 * 4, so it survives scrolling.)
 */
export const BodyStartsWithControl: Story = {
  args: { title: 'Reject this AV?', size: 'sm' },
  render: (args) => (
    <Modal {...args} footer={<ConfirmFooter onClose={args.onClose} />}>
      <Field label="Reason">
        <Input />
      </Field>
    </Modal>
  ),
  play: async () => {
    const dialog = await screen.findByRole('dialog');
    const body = dialog.querySelector('header')!.nextElementSibling as HTMLElement;
    /* 12 at rest: the header's 8 below its text plus the body's own 4. */
    const head = dialog.querySelector('header') as HTMLElement;
    await expect(
      parseFloat(getComputedStyle(head).paddingBottom) + parseFloat(getComputedStyle(body).paddingTop),
    ).toBe(12);
    /* Room for the last control's focus ring (2px outline + 2px offset). */
    await expect(parseFloat(getComputedStyle(body).paddingBottom)).toBeGreaterThanOrEqual(4);
  },
};

/**
 * A form inside a dialog. `initialFocusRef` overrides the default and puts focus
 * straight on the first input, because there is exactly one thing to do here and
 * the user should be able to start typing. The `<form>` owns submission; labels
 * come from `Field`, never from the dialog title.
 */
export const WithForm: Story = {
  render: (args) => {
    const FormDialog = () => {
      const nameRef = React.useRef<HTMLInputElement>(null);
      return (
        <Modal
          {...args}
          title="Invite a supplier"
          description="They receive an email with a link to the claim."
          initialFocusRef={nameRef}
          footer={
            <>
              <ModalCancel onClick={args.onClose} />
              <ModalConfirm type="submit" form="modal-invite-form">
                Send invite
              </ModalConfirm>
            </>
          }
        >
          <form
            id="modal-invite-form"
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              args.onClose();
            }}
          >
            <Field label="Full name" required>
              <Input ref={nameRef} fullWidth placeholder="Ada Lovelace" />
            </Field>
            <Field label="Work email" helper="We only use this for claim notifications.">
              <Input fullWidth type="email" placeholder="ada@example.com" />
            </Field>
            <Field label="Reference">
              <Input fullWidth placeholder="CLM-4471" />
            </Field>
          </form>
        </Modal>
      );
    };
    return <FormDialog />;
  },
};

/**
 * A destructive confirmation, and the `sm` width. `dismissible={false}` so a
 * stray click on the backdrop cannot delete anything, `showClose={false}` so the
 * only ways out are the two explicit answers — and Escape, which always works,
 * because a keyboard user must never be sealed in. `role="alertdialog"` makes
 * the description part of the announcement.
 *
 * Focus deliberately starts on the panel, not on "Delete": the first Tab lands
 * on Cancel, so the dangerous button is never one keystroke away. The
 * `NotDismissible` story below proves both halves.
 */
export const DestructiveConfirmation: Story = {
  args: {
    size: 'sm',
    /* The tone sets the alertdialog role and the grey Cancel + red answer; the footer is hand-built only to show the buttons. Backdrop and ✕ are off by default in this tone too; they are set here to say so. */
    tone: 'critical',
    dismissible: false,
    showClose: false,
    title: 'Delete CLM-4471?',
    description: 'The claim, its 12 attachments and its audit trail are removed permanently.',
    children:
      'Deleting a claim does not notify the supplier. If you only want to stop work on it, move it back to draft instead.',
  },
  render: (args) => (
    <Modal
      {...args}
      footer={
        <>
          <ModalCancel onClick={args.onClose} />
          <ModalConfirm onClick={args.onClose}>Delete claim</ModalConfirm>
        </>
      }
    />
  ),
};

/**
 * `tone="critical"` + `actions`: the standard row without hand-building it. Cancel is the grey
 * `neutral` button, the answer is red, and the dialog is an alertdialog with no ✕ and no
 * backdrop dismissal by default.
 */
export const CriticalTone: Story = {
  args: {
    size: 'sm',
    tone: 'critical',
    title: 'Delete CLM-4471?',
    description: 'The claim, its 12 attachments and its audit trail are removed permanently.',
    actions: { confirm: { label: 'Delete claim' } },
  },
  play: async () => {
    /* Every footer button in a dialog is the same size (`md`, 40 high), the critical pair included. */
    const footer = within(await screen.findByRole('alertdialog', { name: 'Delete CLM-4471?' })).getByRole('button', { name: 'Cancel' }).closest('footer') as HTMLElement;
    for (const button of footer.querySelectorAll('button')) await expect(Math.round(button.getBoundingClientRect().height)).toBe(40);
  },
};

/** The default tone's `actions`: `secondary` Cancel and a `primary` answer. */
export const StandardActions: Story = {
  args: {
    size: 'sm',
    title: 'Publish the changelog?',
    children: 'Everyone in the workspace is notified.',
    actions: { confirm: { label: 'Publish' } },
  },
};

/**
 * Long content scrolls inside the body, not the page — the header and footer
 * stay put and the panel never grows past the viewport. This is also the `lg`
 * width. The body becomes a tab stop only because it overflows, so it can be
 * scrolled with the arrow keys.
 */
export const LongContent: Story = {
  args: { size: 'lg', title: 'Supplier terms' },
  render: (args) => (
    <Modal
      {...args}
      description="Version 4.2 — effective 1 September"
      footer={
        <>
          <ModalCancel onClick={args.onClose}>Decline</ModalCancel>
          <ModalConfirm onClick={args.onClose}>Accept</ModalConfirm>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {Array.from({ length: 14 }, (_, i) => (
          <p key={i} className="text-body-sm-regular">
            <span className="text-text-primary">Clause {i + 1}. </span>
            Added Value contributions are reconciled monthly against the agreed baseline. Where a
            contribution cannot be evidenced within the reporting window it is carried forward
            once, and once only, to the following period.
          </p>
        ))}
        <a href="#terms-end" className="text-body-sm-regular text-text-link-default underline">
          A link at the very bottom, to check the trap still wraps from here
        </a>
      </div>
    </Modal>
  ),
};

/**
 * A tall body with checkboxes down it. Tabbing to one that has scrolled into view must scroll the **body**, never the dialog's own panel: a checkbox's real input is hidden with `sr-only`
 * (absolutely positioned), and unless the body is the containing block it stays put while the body scrolls, so focusing it drags the panel — the footer ends up at the top of the dialog.
 */
export const TallBodyWithCheckboxes: Story = {
  args: { title: 'Access', size: 'md' },
  render: (args) => (
    <Modal {...args} footer={<ModalConfirm onClick={args.onClose}>Submit</ModalConfirm>}>
      <div className="flex flex-col gap-6 pb-4">
        {Array.from({ length: 24 }, (_, i) => (
          <Checkbox key={i} label={`Domain ${i + 1}`} />
        ))}
      </div>
    </Modal>
  ),
  play: async () => {
    const dialog = await screen.findByRole('dialog', { name: 'Access' });
    const last = within(dialog).getByRole('checkbox', { name: 'Domain 24' });
    last.focus();
    /* The body scrolled to it; the panel itself did not. */
    await expect(dialog.scrollTop).toBe(0);
    await expect(within(dialog).getByRole('button', { name: 'Submit' }).getBoundingClientRect().bottom).toBeLessThanOrEqual(dialog.getBoundingClientRect().bottom);
  },
};

/**
 * The widest of the four: 800. The others appear across the stories above —
 * `sm` (384) on the destructive confirmation, `md` (512) on Default, `lg` (640)
 * on Long Content. Widths ride Tailwind's numeric spacing scale, so a dialog is
 * never a raw pixel number.
 */
export const ExtraWide: Story = {
  args: { size: 'xl', title: 'Reconciliation for September' },
  render: (args) => (
    <Modal {...args} footer={<ModalConfirm onClick={args.onClose}>Close</ModalConfirm>}>
      A dialog this wide is for content that needs the room — a table, a diff, a preview — not for
      a sentence like this one.
    </Modal>
  ),
};

/**
 * No visible title, so the name comes from `aria-label` — the type system will
 * not let you ship a dialog with neither. Inspect the panel and you will find
 * `aria-label="Preview attachment"` and no `aria-labelledby`.
 */
export const WithoutTitle: Story = {
  args: { title: undefined, 'aria-label': 'Preview attachment', children: undefined },
  render: (args) => (
    <Modal {...args} aria-label="Preview attachment">
      <div className="grid h-64 place-items-center rounded-md bg-surface-neutral-subtle text-body-sm-regular text-text-tertiary">
        invoice-4471.pdf
      </div>
    </Modal>
  ),
};

/**
 * Every colour is a semantic token, so the dark theme comes for free.
 *
 * **This one cannot be a side-by-side pair like every other component's.** The
 * dialog is portalled to `document.body`, so the `.dark` class has to be on
 * `<html>`; a wrapper `div` inside the page will not reach it. The story sets
 * the theme global instead, which is what the preview's decorator puts on
 * `<html>` — so this is the dark half alone, and Default is the light one.
 */
export const DarkTheme: Story = {
  globals: { theme: 'dark' },
  render: (args) => (
    <Background>
      <Modal
        {...args}
        description="This cannot be undone from the supplier portal."
        footer={<ConfirmFooter onClose={args.onClose} />}
      />
    </Background>
  ),
};

/* ---------------------------------------------------------------------------
 * Opened from a trigger. The focus contract, as tests.
 * Every claim below is from the "focus contract" section of docs/modal.md.
 * ------------------------------------------------------------------------- */

/**
 * The whole contract in one flow: open from the trigger, focus lands on the
 * panel rather than on a button, Tab wraps both ways inside the dialog, Escape
 * closes it, and focus goes back to the trigger that opened it.
 */
export const OpensTrapsAndCloses: Story = {
  args: { open: false },
  render: (args) => (
    <Background>
      <Trigger label="Publish claim">
        {({ open, onClose }) => (
          <Modal
            {...args}
            open={open}
            onClose={onClose}
            description="This cannot be undone from the supplier portal."
            footer={<ConfirmFooter onClose={onClose} />}
          />
        )}
      </Trigger>
    </Background>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Publish claim' });

    /* Nothing is portalled while closed. */
    await expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');

    /* It announces itself: modal, and named by its own visible heading. */
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    const heading = screen.getByRole('heading', { name: 'Publish this claim?' });
    await expect(dialog).toHaveAttribute('aria-labelledby', heading.id);

    /* Focus lands on the panel, not on the close button and not on Publish. */
    await expect(dialog).toHaveFocus();

    const close = screen.getByRole('button', { name: 'Close' });
    const publish = screen.getByRole('button', { name: 'Publish' });

    /* First Tab from the panel reaches the first control. */
    await userEvent.tab();
    await expect(close).toHaveFocus();

    /* Shift+Tab off the front wraps to the last, rather than escaping. */
    await userEvent.tab({ shift: true });
    await expect(publish).toHaveFocus();

    /* Tab off the end wraps back to the first. */
    await userEvent.tab();
    await expect(close).toHaveFocus();

    /* Escape always closes, and the trigger gets focus back. */
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(trigger).toHaveFocus();
  },
};

/**
 * While the dialog is open, every other child of `<body>` carries `inert`, so
 * the page behind is out of the focus order and out of the accessibility tree
 * at once. Closing it puts the page back exactly as it was.
 */
export const BackgroundIsInert: Story = {
  args: { open: false },
  render: (args) => (
    <Background>
      <Trigger label="Publish claim">
        {({ open, onClose }) => (
          <Modal {...args} open={open} onClose={onClose} footer={<ConfirmFooter onClose={onClose} />} />
        )}
      </Trigger>
    </Background>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = bodyChildOf(canvasElement);
    const link = canvas.getByRole('link', { name: /Try tabbing to this link/ });

    await expect(page).not.toHaveAttribute('inert');
    await expect(link).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Publish claim' }));
    await screen.findByRole('dialog');

    /* The page the trigger and the link live on is inert while it is open. */
    await expect(page).toHaveAttribute('inert');
    /* And the dialog's own portal is not. */
    await expect(bodyChildOf(screen.getByRole('dialog'))).not.toHaveAttribute('inert');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(page).not.toHaveAttribute('inert');
  },
};

/**
 * An app's own layer stays usable above an open dialog when it is a child of `<body>`, drawn above the scrim (`z-60`)
 * and marked `aboveModal`: the prototype's reviewer card, whose Next presses the dialog's buttons. Its button works
 * with the dialog open, and the dialog stays open.
 */
function ReviewerCard() {
  const [pressed, setPressed] = React.useState(0);
  return createPortal(
    <aside
      {...aboveModal}
      aria-label="Reviewer card"
      className="fixed bottom-4 left-4 z-60 flex flex-col gap-2 rounded-md border border-stroke-default bg-surface-elevated p-4 shadow-card"
    >
      <p className="m-0 text-body-sm-regular text-text-secondary">Next pressed: {pressed}</p>
      <Button size="sm" onClick={() => setPressed((n) => n + 1)}>
        Next
      </Button>
    </aside>,
    document.body,
  );
}

export const LayerAboveTheDialog: Story = {
  args: { open: false },
  render: (args) => (
    <Background>
      <ReviewerCard />
      <Trigger label="Publish claim">
        {({ open, onClose }) => (
          <Modal {...args} open={open} onClose={onClose} footer={<ConfirmFooter onClose={onClose} />} />
        )}
      </Trigger>
    </Background>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Publish claim' }));
    await screen.findByRole('dialog');

    const card = screen.getByRole('complementary', { name: 'Reviewer card' });
    /* The page behind is inert; the marked layer is not. */
    await expect(bodyChildOf(canvasElement)).toHaveAttribute('inert');
    await expect(card).not.toHaveAttribute('inert');

    await userEvent.click(within(card).getByRole('button', { name: 'Next' }));
    await expect(within(card).getByText('Next pressed: 1')).toBeVisible();
    /* The press didn't reach the backdrop: the dialog is still open. */
    await expect(screen.getByRole('dialog')).toBeVisible();

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  },
};

/**
 * A click on the backdrop closes a dismissible dialog. It takes both the
 * pointer-down and the click: a selection that starts inside the panel and ends
 * outside it does not throw the dialog away.
 */
export const BackdropClickCloses: Story = {
  args: { open: false },
  render: (args) => (
    <Background>
      <Trigger label="Publish claim">
        {({ open, onClose }) => (
          <Modal {...args} open={open} onClose={onClose} footer={<ConfirmFooter onClose={onClose} />} />
        )}
      </Trigger>
    </Background>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Publish claim' }));
    const dialog = await screen.findByRole('dialog');
    const backdrop = dialog.parentElement as HTMLElement;

    /* A press that starts on the panel and ends on the backdrop keeps it open. */
    await userEvent.pointer([
      { target: dialog, keys: '[MouseLeft>]' },
      { target: backdrop },
      { target: backdrop, keys: '[/MouseLeft]' },
    ]);
    await expect(screen.getByRole('dialog')).toBeInTheDocument();

    /* A real click on the backdrop closes it. */
    await userEvent.click(backdrop);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  },
};

/** The dialog's answer saves for a moment, then is done: the shape of every real save. */
function SavingDialog({ open, onClose, ...args }: React.ComponentProps<typeof Modal>) {
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => {
    if (open) setSaving(false);
  }, [open]);
  return (
    <Modal
      {...args}
      open={open}
      onClose={onClose}
      footer={
        <>
          <ModalCancel />
          <ModalConfirm
            loading={saving}
            onClick={() => {
              setSaving(true);
              window.setTimeout(() => setSaving(false), 1500);
            }}
          >
            Publish
          </ModalConfirm>
        </>
      }
    />
  );
}

/**
 * **Nothing closes a dialog while it saves.** Once Publish is loading, the dialog is `busy`: Escape, ✕ and a backdrop click
 * do nothing, Cancel is disabled, and focus stays on Publish (a loading button keeps focus). When the save finishes, all of
 * them work again. `ModalConfirm`'s `loading` turns this on by itself; a dialog whose saving button is a plain `Button`
 * passes `busy`.
 */
export const Saving: Story = {
  args: { open: false },
  render: (args) => (
    <Background>
      <Trigger label="Publish claim">{({ open, onClose }) => <SavingDialog {...args} open={open} onClose={onClose} />}</Trigger>
    </Background>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Publish claim' }));
    const dialog = await screen.findByRole('dialog', { name: 'Publish this claim?' });
    const publish = within(dialog).getByRole('button', { name: 'Publish' });
    await userEvent.click(publish);

    /* Saving: Publish keeps focus, and is busy rather than disabled. */
    await expect(publish).toHaveAttribute('aria-busy', 'true');
    await expect(publish).toHaveAttribute('aria-disabled', 'true');
    await expect(publish).toHaveFocus();
    await expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await expect(within(dialog).getByRole('button', { name: 'Close' })).toBeDisabled();

    /* Escape and a backdrop click leave it open, and focus where it was. */
    await userEvent.keyboard('{Escape}');
    await userEvent.click(dialog.parentElement as HTMLElement);
    await expect(screen.getByRole('dialog', { name: 'Publish this claim?' })).toBeInTheDocument();
    await expect(publish).toHaveFocus();

    /* Saved: everything works again (Cancel is back), and Escape closes it. */
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeEnabled(), { timeout: 3000 });
    await expect(publish).not.toHaveAttribute('aria-busy');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  },
};

/**
 * `dismissible={false}` guards against the accidental gesture — a stray click on
 * the backdrop — and nothing else. Escape still closes it, because taking that
 * away is how a keyboard user gets sealed in. A backdrop click also puts focus
 * back on the panel rather than leaving it on `<body>`.
 */
export const NotDismissible: Story = {
  args: { open: false },
  render: (args) => (
    <Background>
      <Trigger label="Delete claim">
        {({ open, onClose }) => (
          <Modal
            {...args}
            open={open}
            onClose={onClose}
            size="sm"
            tone="critical"
            dismissible={false}
            showClose={false}
            title="Delete CLM-4471?"
            description="The claim, its 12 attachments and its audit trail are removed permanently."
            footer={
              <>
                <ModalCancel />
                <ModalConfirm onClick={onClose}>Delete claim</ModalConfirm>
              </>
            }
          >
            Deleting a claim does not notify the supplier.
          </Modal>
        )}
      </Trigger>
    </Background>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Delete claim' });
    await userEvent.click(trigger);

    const dialog = await screen.findByRole('alertdialog');
    /* An alertdialog announces its consequence, so it must have one. */
    await expect(dialog).toHaveAttribute('aria-describedby');
    /* No close button: the two answers and Escape are the only ways out. */
    await expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();

    /* The dangerous button is two stops away, not one. */
    await userEvent.tab();
    await expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

    /* A backdrop click does not delete anything, and focus goes back inside. */
    await userEvent.click(dialog.parentElement as HTMLElement);
    await expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await expect(dialog).toHaveFocus();

    /* Escape still works. */
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    await expect(trigger).toHaveFocus();
  },
};

/**
 * A dialog that opens a dialog — which is what the review flow draws, and what
 * this was broken for until 11 September 2026.
 *
 * **Only the innermost dialog answers the keyboard.** Escape closes the inner
 * one and leaves the outer standing; Tab cycles inside the inner one. The outer
 * dialog's portal goes `inert` like any other background, so it is dimmed by
 * the inner backdrop and cannot be clicked or tabbed into — which is exactly
 * how the design draws it.
 */
export const NestedDialog: Story = {
  args: { open: false },
  render: function NestedDialogStory(args) {
    const [outer, setOuter] = React.useState(false);
    const [inner, setInner] = React.useState(false);
    return (
      <Background>
        <Button variant="secondary" onClick={() => setOuter(true)}>
          Review claim
        </Button>
        <Modal
          {...args}
          open={outer}
          onClose={() => setOuter(false)}
          title="Review claim"
          footer={
            <>
              <Button variant="critical-primary" onClick={() => setInner(true)}>
                Reject
              </Button>
              <ModalConfirm onClick={() => setOuter(false)}>Accept</ModalConfirm>
            </>
          }
        >
          Everything about the claim, and two ways to answer it.
        </Modal>
        <Modal
          open={inner}
          onClose={() => setInner(false)}
          title="Rejection reason"
          size="sm"
          footer={
            <ModalCancel onClick={() => setInner(false)} />
          }
        >
          Why is it being rejected?
        </Modal>
      </Background>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const named = (name: string) =>
      screen
        .queryAllByRole('dialog')
        .find(
          (d) =>
            document.getElementById(d.getAttribute('aria-labelledby') ?? '')?.textContent === name,
        );

    await userEvent.click(canvas.getByRole('button', { name: 'Review claim' }));
    await waitFor(() => expect(named('Review claim')).toBeTruthy());

    /* Open the inner one. Both are in the document now. */
    await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await waitFor(() => expect(named('Rejection reason')).toBeTruthy());

    const outer = named('Review claim') as HTMLElement;
    const inner = named('Rejection reason') as HTMLElement;

    /* The outer dialog is background now: inert, so neither clickable nor
       tabbable, and dimmed by the inner one's own backdrop. */
    await expect(outer.parentElement).toHaveAttribute('inert');
    await expect(inner.parentElement).not.toHaveAttribute('inert');

    /* Tab belongs to the inner dialog. It used to die on the outer trap. */
    await userEvent.tab();
    await expect(within(inner).getByRole('button', { name: 'Close' })).toHaveFocus();

    /* Escape closes the inner one, and only that one. It used to close the
       outer one and leave this orphaned. */
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(named('Rejection reason')).toBeFalsy());
    await expect(named('Review claim')).toBeTruthy();

    /* And the outer dialog is live again. */
    await expect((named('Review claim') as HTMLElement).parentElement).not.toHaveAttribute('inert');

    /* A second Escape closes it. */
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  },
};

/**
 * A popup inside a dialog takes Escape first — a `Popover` here, and the same
 * goes for a select panel, a suggestion list or a `Menu`. The first Escape
 * closes the popup and leaves the dialog standing, with focus back on the
 * popup's trigger. Only an Escape that nothing inside used closes the dialog.
 *
 * Until 29 October 2026 the first Escape closed the dialog and the popup with
 * it: the dialog heard the key before anything inside it did.
 */
export const EscapeClosesPopupFirst: Story = {
  args: { open: false },
  render: (args) => (
    <Background>
      <Trigger label="Publish claim">
        {({ open, onClose }) => (
          <Modal {...args} open={open} onClose={onClose} footer={<ConfirmFooter onClose={onClose} />}>
            <div className="flex flex-col items-start gap-4">
              <Popover
                width="sm"
                trigger={<Button variant="secondary">Who is notified?</Button>}
                content="The supplier’s claims contact, by email, as soon as you publish."
              />
              {/* Long enough to sit under the open panel: the body scrolls, so a
                  panel that ran past its end would be clipped. */}
              <p>
                Once published, the supplier is notified and the claim can no longer be edited.
                Corrections after that go through a credit note on the next statement, and the
                audit trail records who published it and when.
              </p>
            </div>
          </Modal>
        )}
      </Trigger>
    </Background>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Publish claim' });

    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');

    const popoverTrigger = within(dialog).getByRole('button', { name: 'Who is notified?' });
    await userEvent.click(popoverTrigger);
    await expect(popoverTrigger).toHaveAttribute('aria-expanded', 'true');
    await expect(within(dialog).getByText(/claims contact/)).toBeVisible();

    /* The first Escape is the popover's: it closes, focus goes back to its
       trigger, and the dialog stays open. It used to close the dialog. */
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popoverTrigger).toHaveAttribute('aria-expanded', 'false'));
    await expect(within(dialog).queryByText(/claims contact/)).not.toBeInTheDocument();
    await expect(screen.getByRole('dialog')).toBe(dialog);
    await expect(popoverTrigger).toHaveFocus();

    /* Nothing inside has a popup open now, so the next Escape closes the
       dialog and focus goes back to what opened it. */
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(trigger).toHaveFocus();
  },
};
