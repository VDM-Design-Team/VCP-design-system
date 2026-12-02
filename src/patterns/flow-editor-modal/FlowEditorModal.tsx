import * as React from 'react';
import { cn } from '../../lib/cn';
import { checkFlowRoute, type FlowStep } from '../../lib/flow-route';
import { focusFirstInvalid } from '../../lib/focus-first-invalid';
import { Button } from '../../atoms/button';
import { Checkbox } from '../../atoms/checkbox';
import { FlowRoute } from '../../atoms/flow-route';
import { Icon } from '../../atoms/icon';
import { Input } from '../../atoms/input';
import { Select } from '../../atoms/select';
import { Banner } from '../../components/banner';
import { ConfirmModal } from '../../components/confirm-modal';
import { Field } from '../../components/field';
import { FlowStepsEditor } from '../../components/flow-steps-editor';
import { Modal } from '../../components/modal';

/**
 * FlowEditorModal — the dialog to add, edit or duplicate a flow: its name, its owner as the fixed step 1, the steps after
 * it (`FlowStepsEditor`) and a preview of the route. A Super Admin adding a flow chooses its **starting domain**, and can
 * switch to **several starting domains**: one shared name and route, one flow per starting domain, every route and the
 * count previewed. Part of the V2 Flows feature (AV VCP-14289, audit briefs ADMIN-D33-01, SA-D06-01, SA-D07-01).
 *
 * - **One editor for everyone.** An Admin's flows start at their own domain (`owner`). A Super Admin passes no `owner`
 *   and chooses it, and `allowBulk` adds the bulk switch. Editing or duplicating keeps the flow's owner: ownership is
 *   never transferred here.
 * - **Nothing is saved until Save, and nothing is lost by accident.** Cancel, ✕, Escape and the backdrop ask before
 *   throwing away changes ("Discard your changes?"). While a save is in flight (`saving`) nothing closes it. A failed
 *   save (`error`) keeps everything that was entered and says so.
 * - **Rules are checked on Save, never fixed silently.** No name, no starting domain, no step after the owner, a domain
 *   twice in a row, or a name the owner already uses: each is shown at its field and focus goes to the first. In bulk, a
 *   starting domain whose next step is itself is shown in the preview and must be changed or deselected: it is never
 *   skipped, as V2 skips it.
 * - **An AV keeps the route it started with** (decided 2 December 2026). Editing a flow that AVs are on (`flow.usedBy`)
 *   says so before anything changes.
 *
 * It never closes itself on Save: `onSave` hands over the result, and the caller closes it once the flow is saved.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add
 * the token in `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */
export type FlowEditorMode = 'add' | 'edit' | 'duplicate';

/** What Save hands over: one flow, or (bulk) one flow per starting domain with the same name and later steps. */
export type FlowEditorResult =
  | { kind: 'single'; name: string; route: string[] }
  | { kind: 'bulk'; name: string; owners: string[]; next: string[] };

export interface FlowEditorModalProps {
  open: boolean;
  /** Called once the dialog may close: after Cancel with nothing changed, or after "Discard" was confirmed. */
  onClose: () => void;
  mode?: FlowEditorMode;
  /** The flow being edited or duplicated: its name, its route (owner first) and how many unfinished AVs are on it. */
  flow?: { name: string; steps: readonly string[]; usedBy?: number };
  /** The domain new flows start at: an Admin's own. Leave it out for a Super Admin, who chooses. */
  owner?: string;
  /** Every domain a flow can visit, in the order to list them. Also the starting domains a Super Admin can choose. */
  domains: readonly string[];
  /** Offer "Create for several starting domains" (Super Admin, adding). */
  allowBulk?: boolean;
  /** The flow names each owner already uses, to catch a clash before saving: `{ Product: ['Build in Development'] }`. */
  takenNames?: Readonly<Record<string, readonly string[]>>;
  onSave: (result: FlowEditorResult) => void;
  /** The save is in flight: Save spins and nothing closes the dialog. */
  saving?: boolean;
  /** The save failed: what to say. Everything entered stays. */
  error?: React.ReactNode;
}

let nextId = 0;
const toSteps = (domains: readonly string[]): FlowStep[] => domains.map((domain) => ({ id: `flow-edit-${(nextId += 1)}`, domain }));
const and = (names: readonly string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const avs = (n: number) => `${n} ${n === 1 ? 'AV' : 'AVs'}`;

interface Draft {
  name: string;
  owner: string;
  bulk: boolean;
  owners: string[];
  steps: FlowStep[];
}

function startingDraft(mode: FlowEditorMode, flow: FlowEditorModalProps['flow'], owner?: string): Draft {
  if (flow && mode !== 'add') {
    return {
      name: mode === 'duplicate' ? `${flow.name} (copy)` : flow.name,
      owner: flow.steps[0] ?? '',
      bulk: false,
      owners: [],
      steps: toSteps(flow.steps.slice(1)),
    };
  }
  return { name: '', owner: owner ?? '', bulk: false, owners: [], steps: [] };
}

const snapshot = (d: Draft) => JSON.stringify({ ...d, steps: d.steps.map((s) => s.domain) });

export function FlowEditorModal({
  open,
  onClose,
  mode = 'add',
  flow,
  owner: fixedOwner,
  domains,
  allowBulk = false,
  takenNames = {},
  onSave,
  saving = false,
  error,
}: FlowEditorModalProps) {
  const [draft, setDraft] = React.useState<Draft>(() => startingDraft(mode, flow, fixedOwner));
  const [initial, setInitial] = React.useState(() => snapshot(draft));
  const [tried, setTried] = React.useState(0);
  const [filter, setFilter] = React.useState('');
  const [discarding, setDiscarding] = React.useState(false);
  const nameRef = React.useRef<HTMLInputElement>(null);
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const ids = { owners: React.useId(), ownersError: React.useId(), preview: React.useId() };

  /* A fresh form each time it opens. */
  React.useEffect(() => {
    if (!open) return;
    const d = startingDraft(mode, flow, fixedOwner);
    setDraft(d);
    setInitial(snapshot(d));
    setTried(0);
    setFilter('');
    // Only on opening: the props are read as they are then.
  }, [open]);

  /* After a blocked Save, take the person to the first field that needs them. */
  React.useEffect(() => {
    if (tried && bodyRef.current) focusFirstInvalid(bodyRef.current);
  }, [tried]);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const ownerChosen = mode !== 'add' || !!fixedOwner;
  const canBulk = allowBulk && mode === 'add' && !fixedOwner;
  const bulk = canBulk && draft.bulk;
  const owner = draft.owner;
  const name = draft.name.trim();

  // ---- the rules ----
  const check = checkFlowRoute(bulk ? '' : owner, draft.steps);
  const firstNext = draft.steps[0]?.domain;
  const clashingOrigins = bulk ? draft.owners.filter((o) => o === firstNext) : [];
  const nameTakenBy = (bulk ? draft.owners : [owner]).filter(
    (o) => o && name && takenNames[o]?.includes(name) && !(mode === 'edit' && flow?.name === name),
  );
  const errors = {
    name: !name ? 'Give the flow a name.' : nameTakenBy.length ? `${and(nameTakenBy)} already ${nameTakenBy.length === 1 ? 'has' : 'have'} a flow called “${name}”.` : undefined,
    owner: !bulk && !owner ? 'Choose the domain this flow starts at.' : undefined,
    owners: bulk && draft.owners.length === 0 ? 'Choose at least one starting domain.' : undefined,
  };
  const valid = !errors.name && !errors.owner && !errors.owners && check.valid && clashingOrigins.length === 0;
  const dirty = snapshot(draft) !== initial;

  const save = () => {
    if (!valid) {
      setTried((n) => n + 1);
      return;
    }
    const next = draft.steps.map((s) => s.domain);
    onSave(bulk ? { kind: 'bulk', name, owners: draft.owners, next } : { kind: 'single', name, route: [owner, ...next] });
  };

  const requestClose = () => {
    if (saving) return;
    if (dirty) setDiscarding(true);
    else onClose();
  };

  const title = mode === 'edit' ? 'Edit Flow' : mode === 'duplicate' ? 'Duplicate Flow' : bulk ? 'Add Flows' : 'Add Flow';
  const saveLabel =
    mode === 'edit' ? 'Save Changes' : bulk ? (draft.owners.length > 1 ? `Create ${draft.owners.length} Flows` : 'Create Flow') : 'Add Flow';
  const description = bulk
    ? 'Choose the domains these flows start at, then the steps they share. Each starting domain gets its own flow with the same name.'
    : 'Choose the domains this work goes through, in order. A domain can come back later in the route, never twice in a row.';

  // ---- the starting domain(s) ----
  const shown = domains.filter((d) => d.toLowerCase().includes(filter.trim().toLowerCase()));
  const allShownChosen = shown.length > 0 && shown.every((d) => draft.owners.includes(d));
  const toggleOwner = (d: string, on: boolean) =>
    set({ owners: domains.filter((x) => (x === d ? on : draft.owners.includes(x))) });
  const chooseAllShown = () => set({ owners: domains.filter((x) => draft.owners.includes(x) || shown.includes(x)) });

  const startingDomain = !ownerChosen && (
    <div className="flex flex-col gap-3">
      {!bulk && (
        <Field label="Starting domain" required error={tried ? errors.owner : undefined} helper="The flow belongs to this domain, and it stays its first step.">
          <Select placeholder="Choose a domain" value={owner} onChange={(v) => set({ owner: v })} options={[...domains]} fullWidth />
        </Field>
      )}
      {canBulk && (
        <Checkbox
          label="Create for several starting domains"
          checked={draft.bulk}
          onChange={(on) => set({ bulk: on, owners: on && owner ? [owner] : [] })}
        />
      )}
    </div>
  );

  const ownersPicker = bulk && (
    <fieldset
      className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0"
      aria-describedby={[ids.owners, tried && errors.owners ? ids.ownersError : null].filter(Boolean).join(' ')}
      aria-invalid={tried && errors.owners ? true : undefined}
    >
      <legend className="p-0 text-label-sm-medium text-text-primary">
        Starting domains<span aria-hidden="true" className="text-accent-critical-outline-content-default"> *</span>
        <span className="sr-only"> (required)</span>
      </legend>
      <Input
        aria-label="Filter starting domains"
        placeholder="Filter domains"
        leadingIcon={<Icon name="magnifying-glass" size={16} />}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        fullWidth
      />
      <div className="flex flex-wrap items-center gap-x-4">
        <span id={ids.owners} className="mr-auto text-caption-md-regular text-text-tertiary">
          {draft.owners.length} of {domains.length} selected
        </span>
        <Button variant="link" size="sm" onClick={chooseAllShown} disabled={allShownChosen}>
          {filter.trim() ? `Select all ${shown.length} shown` : `Select all ${domains.length}`}
        </Button>
        {draft.owners.length > 0 && (
          <Button variant="link" size="sm" onClick={() => set({ owners: [] })}>
            Clear selection
          </Button>
        )}
      </div>
      {shown.length === 0 ? (
        <p className="m-0 text-body-sm-regular text-text-tertiary">No domain matches “{filter.trim()}”. Your selection is kept.</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {shown.map((d) => (
            <Checkbox
              key={d}
              label={d}
              fullWidth
              checked={draft.owners.includes(d)}
              onChange={(on) => toggleOwner(d, on)}
              aria-describedby={clashingOrigins.includes(d) ? `${ids.preview}-${d}` : undefined}
              className={cn(
                'rounded-md border px-3',
                clashingOrigins.includes(d)
                  ? 'border-accent-critical-outline-border-default'
                  : draft.owners.includes(d)
                    ? 'border-stroke-brand-strong bg-surface-brand-faint'
                    : 'border-stroke-default',
              )}
            />
          ))}
        </div>
      )}
      {tried > 0 && errors.owners && (
        <p id={ids.ownersError} role="alert" className="m-0 flex items-start gap-1 text-caption-md-medium text-accent-critical-outline-content-default">
          <Icon name="warning-circle" size={16} className="shrink-0" aria-hidden="true" />
          {errors.owners}
        </p>
      )}
    </fieldset>
  );

  const next = draft.steps.map((s) => s.domain);
  const preview = bulk ? (
    <section aria-labelledby={`${ids.preview}-h`} className="flex flex-col gap-2 rounded-md border border-stroke-subtle bg-surface-neutral-faint p-4">
      <h3 id={`${ids.preview}-h`} className="m-0 text-body-sm-semibold text-text-primary">
        {draft.owners.length === 0 ? 'Nothing to create yet' : `Will create ${draft.owners.length} ${draft.owners.length === 1 ? 'flow' : 'flows'}`}
      </h3>
      {clashingOrigins.length > 0 && (
        <p className="m-0 text-caption-md-regular text-text-secondary">
          {clashingOrigins.length === 1 ? '1 starting domain needs' : `${clashingOrigins.length} starting domains need`} a change before anything is created.
        </p>
      )}
      {draft.owners.length > 0 && next.length === 0 && (
        <p className="m-0 text-caption-md-regular text-text-tertiary">Add the next domain to see each route.</p>
      )}
      {draft.owners.length > 0 && next.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {draft.owners.map((o) => (
            <li key={o} className="flex flex-col gap-1">
              <FlowRoute steps={[o, ...next]} size="sm" emphasizeFirst label={`Route of the flow starting at ${o}`} />
              {clashingOrigins.includes(o) && (
                <p id={`${ids.preview}-${o}`} className="m-0 flex items-start gap-1 text-caption-md-medium text-accent-critical-outline-content-default">
                  <Icon name="warning-circle" size={16} className="shrink-0" aria-hidden="true" />
                  {o} can’t start this route: its next step is {o} too. Change step 2, or deselect {o}.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  ) : (
    <div className="flex flex-col gap-1">
      <span className="text-label-sm-medium text-text-primary">Route preview</span>
      {owner ? (
        <FlowRoute steps={[owner, ...next]} label="Route preview" />
      ) : (
        <p className="m-0 text-body-sm-regular text-text-tertiary">Choose a starting domain to see the route.</p>
      )}
    </div>
  );

  return (
    <>
      <Modal
        open={open}
        onClose={requestClose}
        title={title}
        description={description}
        size={bulk ? 'xl' : 'lg'}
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
          {mode === 'edit' && !!flow?.usedBy && (
            <Banner tone="info" title={`In use on ${avs(flow.usedBy)}`}>
              Those AVs keep the route they started with. Your changes apply to AVs that choose this flow from now on.
            </Banner>
          )}

          <Field
            label="Name"
            required
            error={tried ? errors.name : undefined}
            helper={bulk ? 'Every flow created here gets this name. Each belongs to a different domain, so they never clash.' : undefined}
          >
            <Input ref={nameRef} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Build, then final review" fullWidth />
          </Field>

          {startingDomain}

          <div className={cn('grid gap-5', bulk && 'md:grid-cols-2')}>
            {bulk && (
              <div className="flex min-w-0 flex-col gap-4">
                {ownersPicker}
                {preview}
              </div>
            )}
            <div className="flex min-w-0 flex-col gap-4">
              <FlowStepsEditor
                owner={bulk ? '' : owner}
                ownerLabel={bulk ? 'Each starting domain' : 'Choose a starting domain'}
                hint={bulk ? 'Every starting domain gets its own flow with these steps.' : owner ? undefined : 'The starting domain is step 1.'}
                steps={draft.steps}
                onChange={(steps) => set({ steps })}
                domains={domains}
                showRequired={tried > 0}
                label={bulk ? 'Then the work goes to' : 'Steps'}
              />
              {!bulk && preview}
            </div>
          </div>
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
FlowEditorModal.displayName = 'FlowEditorModal';
