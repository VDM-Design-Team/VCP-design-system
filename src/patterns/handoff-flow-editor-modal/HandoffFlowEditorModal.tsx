import * as React from 'react';
import { checkHandoffFlowSteps, handoffFlowStepStages, toHandoffFlowSteps, type HandoffFlowStep, type HandoffFlowUnavailableDomains } from '../../lib/handoff-flow-route';
import { focusFirstInvalid } from '../../lib/focus-first-invalid';
import { Icon } from '../../atoms/icon';
import { Input } from '../../atoms/input';
import { Select } from '../../atoms/select';
import { Banner } from '../../components/banner';
import { ConfirmModal } from '../../components/confirm-modal';
import { Field } from '../../components/field';
import { HandoffFlowAVList, HandoffFlowAVListToggle, type HandoffFlowAV } from '../../components/handoff-flow-av-list';
import { HandoffFlowStepsEditor } from '../../components/handoff-flow-steps-editor';
import { Modal } from '../../components/modal';

/**
 * HandoffFlowEditorModal — the dialog to add, edit or duplicate a flow, in the order it is thought through: its **name**, then
 * its **Steps** (`HandoffFlowStepsEditor`: a Start step, a Last step and any between, each a domain, each one's stages
 * customizable), then **which domain it is for**. Part of the V2 Handoff Flows feature (AV VCP-14289), redesigned 2 Dec 2026.
 *
 * - **A flow is assigned to one domain**, the only one whose initiators and Admins can choose it for an AV. A **Super
 *   Admin** (no `owner`) chooses the domain last, under the steps, and their route can start anywhere (decided 2 Dec
 *   2026). An **Admin** passes their own as `owner`: their flow is assigned to it and **starts in it**, the first step
 *   shown locked, "Your domain", in Add and Duplicate alike (decided 8 Dec 2026; a copy of a flow that starts elsewhere
 *   starts in theirs). Editing never changes the first step or the assignment. Duplicating lets a Super Admin choose again.
 * - **Who customizes which step.** A Super Admin can leave stages out at every step; an Admin only at the steps in their
 *   own domain. The rest say so.
 * - **Nothing is saved until Save, and nothing is lost by accident.** Cancel, ✕, Escape and the backdrop ask before
 *   throwing away changes ("Discard your changes?"). While a save is in flight (`saving`) nothing closes it. A failed
 *   save (`error`) keeps everything that was entered and says so.
 * - **Rules are checked on Save, never fixed silently.** No name, a name the domain already uses, a step with no domain,
 *   or no domain assigned: each is shown at its field and focus goes to the first. A domain twice in a row shows at once.
 * - **Domains that can't take new AVs** (`unavailableDomains`: Handoff Flows off, or inactive) are listed but not choosable, and
 *   a step on one is warned (`HandoffFlowStepsEditor`). Saving is still allowed: the flow just can't take new AVs until the
 *   step changes or the domain can take them again.
 * - **A flow AVs use keeps its steps; its name can always change** (decided 7 Dec 2026, replacing 4.0.0's "an AV keeps
 *   the route it started with"). Editing a flow in use (`flow.usedBy`) opens with the name editable and the steps
 *   read-only under "It's in use on 3 AVs, so its steps can't change". "3 AVs" opens the list of them (`flow.usedOn`,
 *   `HandoffFlowAVList`), each a link to its AV page, where ⋮ → Remove from flow takes it off. Duplicating is never locked.
 *
 * It never closes itself on Save: `onSave` hands over the result, and the caller closes it once the flow is saved.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type HandoffFlowEditorMode = 'add' | 'edit' | 'duplicate';

/** A saved flow, as the dialog opens it. */
export interface HandoffFlowEditorFlow {
  name: string;
  /** Its route, Start step first. */
  steps: readonly string[];
  /** The domain it is assigned to. Flows saved before 4.0.0 have none: their first step is taken. */
  owner?: string;
  /** The stages each step leaves out: `skip[i]` for step `i`. */
  skip?: readonly (readonly string[] | undefined)[];
  /**
   * How many AVs use it: proposed (Pending, Backlog or Rejected) or under way. Drafts, completed and stopped flows don't
   * count. Above 0, editing locks the steps. Left out, `usedOn`'s length.
   */
  usedBy?: number;
  /** Those AVs, for the list "3 AVs" opens. Left out, "3 AVs" is plain text. */
  usedOn?: readonly HandoffFlowAV[];
}

/** What Save hands over. */
export interface HandoffFlowEditorResult {
  name: string;
  /** The domain the flow is assigned to. */
  owner: string;
  /** Every step's domain, Start first. */
  route: string[];
  /** The stages each step leaves out, `skip[i]` for step `i`: empty where it keeps them all. */
  skip: string[][];
}

export interface HandoffFlowEditorModalProps {
  open: boolean;
  /** Called once the dialog may close: after Cancel with nothing changed, or after "Discard" was confirmed. */
  onClose: () => void;
  mode?: HandoffFlowEditorMode;
  /** The flow being edited or duplicated. */
  flow?: HandoffFlowEditorFlow;
  /** An Admin's own domain: every flow they make is assigned to it. Leave it out for a Super Admin, who chooses. */
  owner?: string;
  /** Every domain a step can be, and a flow can be assigned to, in the order to list them. */
  domains: readonly string[];
  /** Each domain's own stages after In Progress, for Customize: `{ Development: ['For review', …] }`. */
  domainStages?: Readonly<Record<string, readonly string[]>>;
  /** Domains that can't take new AVs, and why: `{ 'Quality Assurance': 'flows-off', Marketing: 'inactive' }`. */
  unavailableDomains?: HandoffFlowUnavailableDomains;
  /** The flow names each domain already uses, to catch a clash before saving: `{ Development: ['Build and check'] }`. */
  takenNames?: Readonly<Record<string, readonly string[]>>;
  onSave: (result: HandoffFlowEditorResult) => void;
  /** The save is in flight: Save spins and nothing closes the dialog. */
  saving?: boolean;
  /** The save failed: what to say. Everything entered stays. */
  error?: React.ReactNode;
}

const avs = (n: number) => `${n} ${n === 1 ? 'AV' : 'AVs'}`;

interface Draft {
  name: string;
  owner: string;
  steps: HandoffFlowStep[];
}

function startingDraft(mode: HandoffFlowEditorMode, flow: HandoffFlowEditorFlow | undefined, owner?: string): Draft {
  if (flow && mode !== 'add') {
    const steps = toHandoffFlowSteps(flow.steps, flow.skip);
    /* An Admin's new flow starts in their own domain, a copy too: a copy of one that starts elsewhere starts there
       instead, with that step's stages as their domain has them. Editing keeps the start it was saved with. */
    if (owner && mode === 'duplicate' && steps[0] && steps[0].domain !== owner) steps[0] = { ...steps[0], domain: owner, skip: undefined };
    return {
      name: mode === 'duplicate' ? `${flow.name} (copy)` : flow.name,
      owner: owner ?? flow.owner ?? flow.steps[0] ?? '',
      steps,
    };
  }
  /* An Admin's flow starts in their own domain (decided 8 Dec 2026); a Super Admin's anywhere. */
  return { name: '', owner: owner ?? '', steps: toHandoffFlowSteps(owner ? [owner, ''] : []) };
}

const snapshot = (d: Draft) =>
  JSON.stringify({ name: d.name, owner: d.owner, steps: d.steps.map((s) => [s.domain, [...(s.skip ?? [])].sort()]) });

export function HandoffFlowEditorModal({
  open,
  onClose,
  mode = 'add',
  flow,
  owner: adminDomain,
  domains,
  domainStages = {},
  unavailableDomains,
  takenNames = {},
  onSave,
  saving = false,
  error,
}: HandoffFlowEditorModalProps) {
  const [draft, setDraft] = React.useState<Draft>(() => startingDraft(mode, flow, adminDomain));
  const [initial, setInitial] = React.useState(() => snapshot(draft));
  const [tried, setTried] = React.useState(0);
  const [discarding, setDiscarding] = React.useState(false);
  const [listOpen, setListOpen] = React.useState(false);
  const listId = React.useId();
  const nameRef = React.useRef<HTMLInputElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);

  /* A fresh form each time it opens. */
  React.useEffect(() => {
    if (!open) return;
    const d = startingDraft(mode, flow, adminDomain);
    setDraft(d);
    setInitial(snapshot(d));
    setTried(0);
    setListOpen(false);
    // Only on opening: the props are read as they are then.
  }, [open]);

  /* After a blocked Save, take the person to the first field that needs them. */
  React.useEffect(() => {
    if (tried && bodyRef.current) focusFirstInvalid(bodyRef.current);
  }, [tried]);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const superAdmin = !adminDomain;
  /* A Super Admin chooses the domain when adding or duplicating; editing keeps it. */
  const choosesDomain = superAdmin && mode !== 'edit';
  const owner = draft.owner;
  const name = draft.name.trim();

  // ---- the rules ----
  const check = checkHandoffFlowSteps(draft.steps);
  const nameTaken = !!owner && !!name && !!takenNames[owner]?.includes(name) && !(mode === 'edit' && flow?.name === name);
  const errors = {
    name: !name ? 'Give the flow a name.' : nameTaken ? `${owner} already has a flow called “${name}”.` : undefined,
    owner: !owner ? 'Choose the domain this flow is for.' : undefined,
  };
  const valid = !errors.name && !errors.owner && check.valid;
  const dirty = snapshot(draft) !== initial;

  const save = () => {
    if (!valid) {
      setTried((n) => n + 1);
      return;
    }
    const skip = draft.steps.map((s, i) => {
      const stages = handoffFlowStepStages(domainStages[s.domain], { start: i === 0 });
      /* Only stages this step has, and never its last. */
      return stages.slice(0, -1).filter((stage) => s.skip?.includes(stage));
    });
    onSave({ name, owner, route: draft.steps.map((s) => s.domain), skip });
  };

  const requestClose = () => {
    if (saving) return;
    if (dirty) setDiscarding(true);
    else onClose();
  };

  const title = mode === 'edit' ? 'Edit Flow' : mode === 'duplicate' ? 'Duplicate Flow' : 'Add Flow';
  const saveLabel = mode === 'edit' ? 'Save Changes' : 'Add Flow';
  const description = choosesDomain
    ? 'Name the flow, choose the domains it goes through, then the domain it is for.'
    : 'Name the flow and choose the domains it goes through.';

  /* A flow AVs use keeps its steps: only its name can change. */
  const inUse = mode === 'edit' ? (flow?.usedBy ?? flow?.usedOn?.length ?? 0) : 0;
  const usedOn = flow?.usedOn?.length ? flow.usedOn : undefined;
  const lockedNotice = inUse > 0 && (
    <div className="flex flex-col gap-3">
      <p className="m-0 flex items-start gap-2 rounded-md bg-surface-neutral-faint p-3 text-body-sm-regular text-text-secondary">
        <Icon name="info" size={16} className="mt-0.5 shrink-0 text-text-tertiary" aria-hidden="true" />
        <span>
          It’s in use on{' '}
          {usedOn ? <HandoffFlowAVListToggle count={inUse} expanded={listOpen} controls={listId} onClick={() => setListOpen((o) => !o)} /> : avs(inUse)}, so
          its steps can’t change. To change them, remove those AVs from the flow first.
        </span>
      </p>
      {usedOn && listOpen && <HandoffFlowAVList id={listId} avs={usedOn} />}
    </div>
  );

  const canCustomize = React.useCallback((d: string) => superAdmin || d === adminDomain, [superAdmin, adminDomain]);
  /* An Admin never chooses the first step: it is their domain, or, editing one a Super Admin made, where it was saved. */
  const start = draft.steps[0]?.domain ?? '';
  const ownStart = !superAdmin && start === adminDomain;
  const stepsDescription = superAdmin
    ? undefined
    : `It starts in ${start}${ownStart ? ', your domain' : ''}. A domain can come back later, never twice in a row.`;

  return (
    <>
      <Modal
        open={open}
        onClose={requestClose}
        title={title}
        description={description}
        size="lg"
        busy={saving}
        initialFocusRef={nameRef}
        actions={{ cancelLabel: 'Cancel', confirm: { label: saveLabel, onClick: save, loading: saving } }}
      >
        <div ref={bodyRef} className="flex flex-col gap-5">
          {error && (
            <Banner tone="critical" title="The flow wasn’t saved" live="assertive">
              {error} Everything you entered is still here.
            </Banner>
          )}

          <Field label="Name" required error={tried ? errors.name : undefined}>
            <Input ref={nameRef} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Build, then final review" fullWidth />
          </Field>

          <HandoffFlowStepsEditor
            steps={draft.steps}
            onChange={(steps) => set({ steps })}
            domains={domains}
            domainStages={domainStages}
            canCustomize={canCustomize}
            customizeHint={superAdmin ? undefined : `You can customize the steps in ${adminDomain}, your domain.`}
            showErrors={tried > 0}
            disabled={saving}
            unavailableDomains={unavailableDomains}
            readOnly={inUse > 0}
            notice={lockedNotice}
            description={inUse > 0 ? undefined : stepsDescription}
            lockedStart={superAdmin ? undefined : { note: ownStart ? 'Your domain' : undefined }}
          />

          {choosesDomain ? (
            <Field
              label="Assign to"
              required
              error={tried ? errors.owner : undefined}
              helper="Only this domain’s initiators and Admins can choose this flow for an AV."
            >
              <Select placeholder="Choose a domain" value={owner} onChange={(v) => set({ owner: v })} options={[...domains]} fullWidth />
            </Field>
          ) : (
            /* An Admin adding or duplicating isn't told where: the locked first step says it (decided 8 Dec 2026). */
            mode === 'edit' && (
              <p className="m-0 flex items-start gap-2 rounded-md bg-surface-neutral-faint p-3 text-body-sm-regular text-text-secondary">
                <Icon name="info" size={16} className="mt-0.5 shrink-0 text-text-tertiary" aria-hidden="true" />
                <span>
                  This flow is assigned to <strong className="font-semibold text-text-primary">{owner}</strong>: only its initiators and
                  Admins can choose it for an AV.
                </span>
              </p>
            )
          )}
        </div>
      </Modal>
      <ConfirmModal
        open={discarding}
        onClose={() => setDiscarding(false)}
        onConfirm={() => {
          setDiscarding(false);
          onClose();
        }}
        title="Discard your changes?"
        description={mode === 'edit' ? 'The flow stays as it was saved. What you changed here will be lost.' : 'This flow isn’t saved. What you entered will be lost.'}
        confirmLabel="Discard"
        cancelLabel="Keep editing"
      />
    </>
  );
}
HandoffFlowEditorModal.displayName = 'HandoffFlowEditorModal';
