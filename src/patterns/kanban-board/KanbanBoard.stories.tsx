import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, fireEvent, screen, userEvent, waitFor, within } from 'storybook/test';
import { HandoffAVModal } from '../handoff-av-modal';
import { KanbanBoard, type KanbanBoardCard, type KanbanBoardColumn } from './KanbanBoard';

/* The Development stages, as the board frames draw them (K1). */
const STAGES = [
  ['todo', 'To Do'],
  ['progress', 'In Progress'],
  ['review', 'For Review'],
  ['for-qa', 'For QA'],
  ['in-qa', 'In QA'],
  ['deploy', 'Ready for Deploy (For Merging)'],
  ['confirmed', 'Confirmed Prod'],
  ['handoff', 'Handoff'],
  ['completed', 'Completed'],
] as const;
type Stage = (typeof STAGES)[number][0];

/* The chain: the work stages a card moves along on the board. */
const CHAIN: Stage[] = STAGES.map(([id]) => id).filter((id) => id !== 'handoff' && id !== 'completed');

/* The moves (K2, K3; Handoff from the board decided 21 Dec 2026, replacing #513): a card in the chain may go to any
   other stage of the chain, or to Handoff (the drop opens the handoff form); a Handoff card only on to Completed
   (through the review, for the initiator or a Development Admin); a Completed card does not move. */
const adminMoves = (from: Stage): Stage[] =>
  from === 'handoff' ? ['completed'] : from === 'completed' ? [] : [...CHAIN.filter((id) => id !== from), 'handoff'];

const av = (n: number, title: string, from: Stage, extra: Partial<KanbanBoardCard> = {}): KanbanBoardCard => ({
  id: `VCP-${n}`,
  reference: `VCP-${n}`,
  title,
  href: `#VCP-${n}`,
  tags: ['VCP'],
  urgency: 'Normal',
  type: 'Type 2',
  points: 3,
  people: ['Amy Lee'],
  dueDate: '2026-12-09',
  moveTo: adminMoves(from),
  canEdit: true,
  canDelete: true,
  ...extra,
});

const BOARD: Record<Stage, KanbanBoardCard[]> = {
  todo: [
    av(14321, 'Export the AV list as CSV with the filters you set', 'todo'),
    av(14318, 'Show the cycle’s capacity on the Planning list', 'todo', { urgency: 'High', type: 'Type 3', points: 5, people: ['Jon Park'], dueDate: '2026-12-10' }),
  ],
  progress: [
    av(14299, '[VCP v2] Kanban board for the Development domain', 'progress', { urgency: 'High', points: 8, people: ['Amy Lee', 'Ravi Shah'], dueDate: '2026-12-04', dueProximity: 'due-soon' }),
    av(14289, '[VCP v2] Flows: send AVs through domain routes', 'progress', { urgency: 'Urgent', points: 13, people: ['Jon Park'], dueDate: '2026-12-08' }),
  ],
  review: [av(14294, '[VCP v2] Domains: per-domain settings and status', 'review', { people: ['Ravi Shah'], points: 5 })],
  'for-qa': [av(14262, 'Task Log Trail: filter by person', 'for-qa', { type: 'Type 3', dueDate: '2026-12-02', dueProximity: 'overdue' })],
  'in-qa': [],
  deploy: [av(14241, 'Email templates: the domain logo in the header', 'deploy', { people: ['Ravi Shah'] })],
  confirmed: [],
  handoff: [av(14233, 'Holiday Registry: import public holidays per country', 'handoff', { urgency: 'Low', type: 'Type 1', points: 2, people: ['Mia Chen'] })],
  completed: [],
};

/** The same board with each card changed by `change`. */
const mapBoard = (change: (card: KanbanBoardCard) => KanbanBoardCard) =>
  Object.fromEntries(STAGES.map(([id]) => [id, BOARD[id].map(change)])) as Record<Stage, KanbanBoardCard[]>;

const columnsOf = (board: Record<Stage, KanbanBoardCard[]>): KanbanBoardColumn[] =>
  STAGES.map(([id, name]) => ({ id, name, cards: board[id] }));

/** The board with the page's half: a move takes the card out of one stage and puts it in another. */
function Live({
  initial = BOARD,
  onMove,
  onAction,
  ...rest
}: { initial?: Record<Stage, KanbanBoardCard[]> } & Partial<React.ComponentProps<typeof KanbanBoard>>) {
  const [board, setBoard] = React.useState(initial);
  return (
    <KanbanBoard
      {...rest}
      columns={columnsOf(board)}
      onAction={onAction}
      onMove={(cardId, to, index) => {
        onMove?.(cardId, to, index);
        setBoard((current) => {
          const next = { ...current } as Record<Stage, KanbanBoardCard[]>;
          let moving: KanbanBoardCard | undefined;
          for (const [id] of STAGES) {
            const at = next[id].findIndex((c) => c.id === cardId);
            if (at >= 0) {
              moving = next[id][at];
              next[id] = next[id].filter((c) => c.id !== cardId);
            }
          }
          if (!moving) return current;
          const target = [...next[to as Stage]];
          target.splice(index, 0, { ...moving, moveTo: adminMoves(to as Stage) });
          next[to as Stage] = target;
          return next;
        });
      }}
    />
  );
}

const meta = {
  title: 'Patterns/KanbanBoard',
  component: KanbanBoard,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The stages of a cycle side by side, each with its Added Values as cards, and the moves between them: ' +
          'drag a card, pick it up with the keyboard (Space, Left/Right, Space; Escape cancels), or use ⋯ → Move ' +
          'to…. The board decides from each card’s data what this person may do; the page passes the rules in ' +
          'and moves the card. Kanban frames K1–K18, decided 3 Dec 2026.',
      },
    },
  },
  decorators: [
    (Story, { parameters }) => (
      <div className={parameters.theme === 'dark' ? 'dark' : undefined}>
        <div className="bg-surface-canvas p-8">
          <Story />
        </div>
      </div>
    ),
  ],
  args: { columns: columnsOf(BOARD), onMove: fn(), onAction: fn() },
  argTypes: { columns: { control: false } },
} satisfies Meta<typeof KanbanBoard>;

export default meta;
type Story = StoryObj<typeof meta>;

const cardEl = (canvasElement: HTMLElement, id: string) =>
  canvasElement.querySelector<HTMLElement>(`[data-kanban-card="${id}"]`) as HTMLElement;
const columnOf = (el: HTMLElement) => el.closest<HTMLElement>('[data-kanban-column]')?.dataset.kanbanColumn;
const live = (canvasElement: HTMLElement) => canvasElement.querySelector('[aria-live]') as HTMLElement;

/** An Admin's board (Figma K1): every stage, its count, its cards. The row scrolls sideways. */
export const Default: Story = {
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', { name: 'To Do, 2 added values' })).toBeVisible();
    await expect(c.getByRole('heading', { name: 'In QA, 0 added values' })).toBeInTheDocument();
    /* A movable card says how to move it. */
    const card = cardEl(canvasElement, 'VCP-14321');
    await expect(card).toHaveAccessibleDescription(/Press Space to pick the card up/);
  },
};

/** Keyboard: Space picks the card up, Right chooses the next stage, Space drops it. Focus goes with it. */
export const KeyboardMove: Story = {
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ args, canvasElement }) => {
    const card = cardEl(canvasElement, 'VCP-14321');
    card.focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(live(canvasElement)).toHaveTextContent('Picked up Export the AV list as CSV with the filters you set, in To Do.'));
    await expect(card).toHaveAttribute('data-state', 'lifted');
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(live(canvasElement)).toHaveTextContent('is over In Progress.'));
    const progress = canvasElement.querySelector('[data-kanban-column="progress"]') as HTMLElement;
    await expect(progress).toHaveAttribute('data-drop-state', 'over');
    await userEvent.keyboard(' ');
    await expect(args.onMove).toHaveBeenCalledWith('VCP-14321', 'progress', 2);
    await waitFor(() => expect(live(canvasElement)).toHaveTextContent('moved to In Progress.'));
    /* The card is in its new stage, and still has focus. */
    await waitFor(() => expect(columnOf(document.activeElement as HTMLElement)).toBe('progress'));
    await expect(document.activeElement).toHaveAttribute('data-kanban-card', 'VCP-14321');
  },
};

/** Escape puts the card back where it was, and says so. */
export const KeyboardCancel: Story = {
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ args, canvasElement }) => {
    const card = cardEl(canvasElement, 'VCP-14294');
    card.focus();
    await userEvent.keyboard(' {ArrowRight}{ArrowRight}{Escape}');
    await waitFor(() =>
      expect(live(canvasElement)).toHaveTextContent(
        'Moving [VCP v2] Domains: per-domain settings and status was cancelled. It stays where it was.',
      ),
    );
    await expect(args.onMove).not.toHaveBeenCalled();
    await expect(card).toHaveAttribute('data-state', 'default');
    await expect(document.activeElement).toBe(card);
  },
};

/**
 * A stage the card may not go to fades, is said to be off limits, and refuses the drop (K5). From the chain, Completed
 * is off limits: a card is completed through the review, from Handoff.
 */
export const CannotGoThere: Story = {
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ args, canvasElement }) => {
    const card = cardEl(canvasElement, 'VCP-14241');
    card.focus();
    await userEvent.keyboard(' ');
    const completed = canvasElement.querySelector('[data-kanban-column="completed"]') as HTMLElement;
    await expect(completed).toHaveAttribute('data-drop-state', 'cannot-drop');
    await expect(completed).toHaveAttribute('aria-disabled', 'true');
    await expect(canvasElement.querySelector('[data-kanban-column="handoff"]')).toHaveAttribute('data-drop-state', 'can-drop');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    await waitFor(() => expect(live(canvasElement)).toHaveTextContent("is over Completed. It can't go there."));
    await userEvent.keyboard(' ');
    await waitFor(() => expect(live(canvasElement)).toHaveTextContent("can't move to Completed. It stays where it was."));
    await expect(args.onMove).not.toHaveBeenCalled();
  },
};

/**
 * ⋯ → Move to… lists only the stages this card may go to (K2): the rest of the chain and Handoff, not Completed. The
 * menu is one list, with no rule above Delete.
 */
export const MoveToFromTheMenu: Story = {
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'More actions for VCP-14241' }));
    await expect(await screen.findByRole('menuitem', { name: 'View Details' })).toBeVisible();
    await expect(screen.queryByRole('separator')).toBeNull();
    await userEvent.click(screen.getByRole('menuitem', { name: /Move to/ }));
    await expect(await screen.findByRole('menuitem', { name: 'Confirmed Prod' })).toBeVisible();
    await expect(screen.getByRole('menuitem', { name: 'Handoff' })).toBeVisible();
    await expect(screen.queryByRole('menuitem', { name: 'Completed' })).toBeNull();
    await userEvent.click(screen.getByRole('menuitem', { name: 'Confirmed Prod' }));
    await expect(args.onMove).toHaveBeenCalledWith('VCP-14241', 'confirmed', 0);
    await waitFor(() => expect(columnOf(cardEl(canvasElement, 'VCP-14241'))).toBe('confirmed'));
  },
};

/** A Handoff card goes on only to Completed (K3), through the review; a Completed card has no Move to…. */
export const HandoffMenu: Story = {
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'More actions for VCP-14233' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Move to/ }));
    await expect(await screen.findByRole('menuitem', { name: 'Completed' })).toBeVisible();
    await expect(screen.queryByRole('menuitem', { name: 'To Do' })).toBeNull();
    await userEvent.keyboard('{Escape}{Escape}');
  },
};

/** The page's half of a Handoff drop: it opens the handoff form and moves the card only once the form is sent. */
function LiveWithHandoff({ initial = BOARD, ...props }: Partial<React.ComponentProps<typeof KanbanBoard>> & { initial?: typeof BOARD }) {
  const [board, setBoard] = React.useState(initial);
  const [handingOff, setHandingOff] = React.useState<{ id: string; index: number } | null>(null);
  const handingOffCard = handingOff ? Object.values(board).flat().find((c) => c.id === handingOff.id) : undefined;
  const move = (cardId: string, to: Stage, index: number) =>
    setBoard((current) => {
      const next = { ...current } as Record<Stage, KanbanBoardCard[]>;
      let moving: KanbanBoardCard | undefined;
      for (const [id] of STAGES) {
        const at = next[id].findIndex((c) => c.id === cardId);
        if (at >= 0) {
          moving = next[id][at];
          next[id] = next[id].filter((c) => c.id !== cardId);
        }
      }
      if (!moving) return current;
      const target = [...next[to]];
      target.splice(index, 0, { ...moving, moveTo: adminMoves(to) });
      next[to] = target;
      return next;
    });
  return (
    <>
      <KanbanBoard
        {...props}
        columns={columnsOf(board)}
        onMove={(cardId, to, index) => {
          props.onMove?.(cardId, to, index);
          /* A Handoff needs its form first: open it, and tell the board the card has not moved yet. */
          if (to === 'handoff') {
            setHandingOff({ id: cardId, index });
            return false;
          }
          move(cardId, to as Stage, index);
        }}
      />
      <HandoffAVModal
        open={handingOff != null}
        /* The form opens over the board, away from the AV's page, so it says which AV it is for. */
        avName={handingOffCard && `${handingOffCard.reference} ${handingOffCard.title}`}
        domain="development"
        defaultDate="2026-12-09"
        onClose={() => setHandingOff(null)}
        onHandoff={() => {
          if (handingOff) move(handingOff.id, 'handoff', handingOff.index);
          setHandingOff(null);
        }}
      />
    </>
  );
}

/**
 * A card dropped on Handoff (decided 21 Dec 2026, replacing #513): the page opens the handoff form over the board and
 * returns `false`, so the card stays where it was. Cancel leaves it there; sending the form moves it to Handoff. Who
 * may hand off is the page's to pass in, as for every move: a User only an AV they are assigned to (VCP-prototype#96).
 */
export const DropOnHandoff: Story = {
  render: (args) => <LiveWithHandoff onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ args, canvasElement }) => {
    const card = cardEl(canvasElement, 'VCP-14241');
    card.focus();
    await userEvent.keyboard(' {ArrowRight}{ArrowRight}');
    await waitFor(() => expect(live(canvasElement)).toHaveTextContent('is over Handoff.'));
    await userEvent.keyboard(' ');
    await expect(args.onMove).toHaveBeenCalledWith('VCP-14241', 'handoff', 1);
    const dialog = within(await screen.findByRole('dialog', { name: 'Handoff Added Value: VCP-14241 Email templates: the domain logo in the header' }));
    await expect(columnOf(cardEl(canvasElement, 'VCP-14241'))).toBe('deploy');
    /* Cancel: the card stays where it was. */
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await expect(columnOf(cardEl(canvasElement, 'VCP-14241'))).toBe('deploy');
    /* Again, and send it: now it moves. */
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'More actions for VCP-14241' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Move to/ }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Handoff' }));
    const again = within(await screen.findByRole('dialog'));
    await userEvent.type(again.getByRole('textbox', { name: 'Demo link 1' }), 'https://example.com/demo');
    await userEvent.click(again.getByRole('button', { name: 'Handoff' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(columnOf(cardEl(canvasElement, 'VCP-14241'))).toBe('handoff'));
  },
};

/**
 * Dropped on Handoff with the mouse, then Cancel: focus goes back to the card, which stays where it was. Nothing had focus during the drag, so
 * the board gives the card focus before the form opens, and the form returns it there.
 */
export const DropOnHandoffWithTheMouse: Story = {
  tags: ['!dev', '!autodocs'],
  render: (args) => <LiveWithHandoff onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ args, canvasElement }) => {
    const card = cardEl(canvasElement, 'VCP-14241');
    const handoff = canvasElement.querySelector('[data-kanban-column="handoff"]') as HTMLElement;
    const board = handoff.parentElement as HTMLElement;
    const from = card.getBoundingClientRect();
    const to = handoff.getBoundingClientRect();
    const start = { clientX: from.left + 20, clientY: from.top + 12 };
    const end = { clientX: to.left + to.width / 2, clientY: to.top + 80 };
    fireEvent.pointerDown(card, { ...start, button: 0, buttons: 1, pointerId: 7 });
    fireEvent.pointerMove(board, { clientX: start.clientX + 10, clientY: start.clientY + 10, buttons: 1, pointerId: 7 });
    fireEvent.pointerMove(board, { ...end, buttons: 1, pointerId: 7 });
    await waitFor(() => expect(handoff).toHaveAttribute('data-drop-state', 'over'));
    fireEvent.pointerUp(board, { ...end, button: 0, pointerId: 7 });
    await expect(args.onMove).toHaveBeenCalledWith('VCP-14241', 'handoff', expect.any(Number));
    const dialog = within(await screen.findByRole('dialog'));
    /* Nothing has moved yet, so the board doesn't say it has. */
    await expect(live(canvasElement)).not.toHaveTextContent('moved to Handoff');
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(cardEl(canvasElement, 'VCP-14241')).toHaveFocus());
    await expect(columnOf(cardEl(canvasElement, 'VCP-14241'))).toBe('deploy');
  },
};

/**
 * A User hands off from the last work stage only, Confirmed Prod, and only an AV they are assigned to (decided 23 Dec 2026; a User moves one
 * stage at a time, Figma K12). The page passes it in `moveTo`: Handoff is there for their card in Confirmed Prod, not for the one in Ready for
 * Deploy.
 */
export const UserHandsOffFromConfirmedProd: Story = {
  render: (args) => (
    <LiveWithHandoff
      onMove={args.onMove}
      onAction={args.onAction}
      initial={{
        ...mapBoard((c) =>
          c.id === 'VCP-14241' ? { ...c, moveTo: ['confirmed'], canDelete: false } : { ...c, moveTo: [], canEdit: false, canDelete: false },
        ),
        confirmed: [av(14275, 'Kanban: hand off from the board', 'confirmed', { moveTo: ['handoff'], canDelete: false })],
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: 'More actions for VCP-14241' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Move to/ }));
    await expect(await screen.findByRole('menuitem', { name: 'Confirmed Prod' })).toBeVisible();
    await expect(screen.queryByRole('menuitem', { name: 'Handoff' })).toBeNull();
    await userEvent.keyboard('{Escape}{Escape}');
    await userEvent.click(c.getByRole('button', { name: 'More actions for VCP-14275' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Move to/ }));
    await expect(await screen.findByRole('menuitem', { name: 'Handoff' })).toBeVisible();
  },
};

/** The menu's other choices go to the page. */
export const MenuActions: Story = {
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'More actions for VCP-14262' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Copy' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Copy Link' }));
    await expect(args.onAction).toHaveBeenCalledWith('VCP-14262', 'copy-link');
  },
};

/** Where a pointer drag starts, and the column and board it happens on. */
const pointerSetup = (canvasElement: HTMLElement) => {
  const card = cardEl(canvasElement, 'VCP-14262');
  const forQa = canvasElement.querySelector('[data-kanban-column="for-qa"]') as HTMLElement;
  const inQa = canvasElement.querySelector('[data-kanban-column="in-qa"]') as HTMLElement;
  const from = card.getBoundingClientRect();
  const target = inQa.getBoundingClientRect();
  const start = { clientX: from.left + 20, clientY: from.top + 12 };
  const end = { clientX: target.left + target.width / 2, clientY: target.top + 80 };
  /* The board holds the pointer once the drag starts, so the moves and the release reach it. */
  const board = inQa.parentElement as HTMLElement;
  fireEvent.pointerDown(card, { ...start, button: 0, buttons: 1, pointerId: 7 });
  fireEvent.pointerMove(board, { clientX: start.clientX + 10, clientY: start.clientY + 10, buttons: 1, pointerId: 7 });
  return { board, forQa, inQa, start, end };
};

/**
 * Drag with the pointer (K5): the card leaves its stage and follows the pointer. Its stage, now empty, gets the dashed
 * edge; the stage under it a solid edge and the gap; the counts follow the card. The drop moves it.
 */
export const PointerDrag: Story = {
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ args, canvasElement }) => {
    const c = within(canvasElement);
    const { board, forQa, inQa, end } = pointerSetup(canvasElement);
    fireEvent.pointerMove(board, { ...end, buttons: 1, pointerId: 7 });
    await waitFor(() => expect(inQa).toHaveAttribute('data-drop-state', 'over'));
    await expect(inQa.querySelector('[data-kanban-gap]')).not.toBeNull();
    await expect(forQa).toHaveAttribute('data-drop-state', 'can-drop');
    await expect(forQa.querySelector('[data-kanban-card]')).toBeNull();
    await expect(c.getByRole('heading', { name: 'For QA, 0 added values' })).toBeInTheDocument();
    await expect(c.getByRole('heading', { name: 'In QA, 1 added value' })).toBeInTheDocument();
    fireEvent.pointerUp(board, { ...end, button: 0, pointerId: 7 });
    await expect(args.onMove).toHaveBeenCalledWith('VCP-14262', 'in-qa', 0);
    await waitFor(() => expect(columnOf(cardEl(canvasElement, 'VCP-14262'))).toBe('in-qa'));
  },
};

/** Dragged back over its own stage, the gap is where it was; let go there, and nothing moves. */
export const PointerDragBack: Story = {
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
  play: async ({ args, canvasElement }) => {
    const c = within(canvasElement);
    const { board, forQa, start, end } = pointerSetup(canvasElement);
    fireEvent.pointerMove(board, { ...end, buttons: 1, pointerId: 7 });
    fireEvent.pointerMove(board, { ...start, buttons: 1, pointerId: 7 });
    await waitFor(() => expect(forQa).toHaveAttribute('data-drop-state', 'over'));
    await expect(forQa.querySelector('[data-kanban-gap]')).not.toBeNull();
    await expect(c.getByRole('heading', { name: 'For QA, 1 added value' })).toBeInTheDocument();
    fireEvent.pointerUp(board, { ...start, button: 0, pointerId: 7 });
    await expect(args.onMove).not.toHaveBeenCalled();
    await waitFor(() => expect(columnOf(cardEl(canvasElement, 'VCP-14262'))).toBe('for-qa'));
    await expect(forQa).toHaveAttribute('data-drop-state', 'idle');
  },
};

/**
 * A User (Figma K11): they may move only their own AVs, and not delete. Someone else’s card takes no focus,
 * has no grab cursor, and its menu has only Copy and View Details.
 */
export const UserView: Story = {
  render: (args) => (
    <Live
      onMove={args.onMove}
      onAction={args.onAction}
      initial={mapBoard((c) =>
        c.id === 'VCP-14262'
          ? { ...c, moveTo: ['in-qa'], canEdit: true, canDelete: false }
          : { ...c, moveTo: [], canEdit: false, canDelete: false },
      )}
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(cardEl(canvasElement, 'VCP-14321')).not.toHaveAttribute('tabindex');
    await expect(cardEl(canvasElement, 'VCP-14262')).toHaveAttribute('tabindex', '0');
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'More actions for VCP-14321' }));
    await screen.findByRole('menuitem', { name: 'View Details' });
    await expect(screen.queryByRole('menuitem', { name: 'Edit' })).toBeNull();
    await expect(screen.queryByRole('menuitem', { name: /Move to/ })).toBeNull();
    await expect(screen.queryByRole('menuitem', { name: /^Delete/ })).toBeNull();
    await userEvent.keyboard('{Escape}');
  },
};

/** With a search on (K7): counts read shown/total, and empty stages say "No matches" with Clear filters. */
export const Filtered: Story = {
  args: {
    filtered: true,
    onClearFilters: fn(),
    columns: STAGES.map(([id, name]) => ({
      id,
      name,
      cards: BOARD[id].filter((c) => c.title.includes('[VCP v2]')),
      total: BOARD[id].length,
    })),
  },
  play: async ({ args, canvasElement }) => {
    const c = within(canvasElement);
    /* Every card in In Progress matches, so its count is just "2". */
    await expect(c.getByRole('heading', { name: 'In Progress, 2 added values' })).toBeInTheDocument();
    await expect(c.getByRole('heading', { name: 'To Do, 0 of 2 added values' })).toBeInTheDocument();
    const todo = canvasElement.querySelector('[data-kanban-column="todo"]') as HTMLElement;
    await userEvent.click(within(todo).getByRole('button', { name: 'Clear filters' }));
    await expect(args.onClearFilters).toHaveBeenCalled();
  },
};

/** A deleted card’s focus goes to the card that took its place, not to the page. */
export const FocusAfterDelete: Story = {
  render: function Render() {
    const [board, setBoard] = React.useState(BOARD);
    return (
      <KanbanBoard
        columns={columnsOf(board)}
        onAction={(id, action) => {
          if (action !== 'delete') return;
          setBoard((current) =>
            Object.fromEntries(STAGES.map(([s]) => [s, current[s].filter((c) => c.id !== id)])) as Record<Stage, KanbanBoardCard[]>,
          );
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'More actions for VCP-14299' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Delete/ }));
    await waitFor(() => expect(document.activeElement).toHaveAttribute('data-kanban-card', 'VCP-14289'));
  },
};

/** Tokens throughout, so dark is free. */
export const Dark: Story = {
  parameters: { theme: 'dark' },
  render: (args) => <Live onMove={args.onMove} onAction={args.onAction} />,
};
