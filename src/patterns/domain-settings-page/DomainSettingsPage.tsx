import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button } from '../../atoms/button';
import { Checkbox } from '../../atoms/checkbox';
import { Input } from '../../atoms/input';
import { Banner } from '../../components/banner';
import { ConfirmModal, confirmations } from '../../components/confirm-modal';
import { DomainStatusTag, type DomainStatus } from '../../components/domain-status-tag';
import { Field } from '../../components/field';
import { Modal } from '../../components/modal';
import { ModuleRow } from '../../components/module-row';
import { PageAccessTable, type PageAccess, type PageAccessGroup, type PageAccessValues } from '../../components/page-access-table';
import { PageTitle } from '../../components/page-title';
import { SaveBar } from '../../components/save-bar';
import { Tabs, tabId, tabPanelId } from '../../components/tabs';

/**
 * DomainSettingsPage — the Super Admin's page for one domain: back to the Domains list, the domain's status and address with
 * **Deactivate domain** (or **Activate domain**), and a card with three tabs, **Modules**, **Page access** and **Settings**, under one
 * save bar. It goes in `AppShell`'s `page` slot. Built to Figma's domain page (VCP Pages - Flows → Domain Page, "Domain settings · VCP
 * v2", node 2188:2118, 3 Dec 2026) and the FigJam flow Admin · 06. Part of the V2 Domains AV (VCP-14294).
 *
 * **What it guarantees:**
 *
 * - **Nothing changes until Save Changes**, and switching tabs keeps the edits: the page holds one draft for all three tabs, and the bar
 *   counts every switch, tick and value that differs from what is saved.
 * - **Turning Handoff Flows off asks first** ("Turn off Handoff Flows for Product?"), with the flows it touches counted (`ownFlows`, `passingFlows`). A blue
 *   answer: nothing is lost. Its Cancel goes back with the change still unsaved.
 * - **Leaving with unsaved changes asks the system's leave question** (`ConfirmModal` with `confirmations.leavePage()`), for Cancel in
 *   the bar and for ←. Cancel in the question stays, with the changes; Confirm drops them and leaves. With no changes, both just leave.
 *   For the sidebar and the rest of the app, `onDirtyChange` reports the state and the browser asks before the tab closes.
 * - **Deactivate domain asks in red** and applies at once, not with Save Changes. **Activate domain** applies at once with no question.
 *   An inactive domain says so in an info banner, and its settings can still be changed.
 * - **Focus is never dropped.** The status button is one button that changes its words, so focus stays on it when the domain changes
 *   state; Save Changes stays focusable when there is nothing left to save; each question hands focus back to what opened it.
 *
 * **What it leaves to the app:** the data, the save, the status change **and the toasts**. Saved: update `settings` and show
 * `toast(changesSaved())`. Failed: leave `settings` alone (the edits stay) and show a critical toast. `onSave`, `onDeactivate` and
 * `onActivate` may return a promise: the button spins until it settles, and a question closes when it resolves and stays when it rejects.
 *
 * Every class below resolves to a design token from the VCP Figma variables. If you need a value that isn't here, add the token in
 * `tokens/` first — never hardcode a hex, px value, or arbitrary Tailwind class.
 */

/** The domain the page is for. */
export interface DomainSettingsDomain {
  /** "Product". The page's `h1`, and the name in its sentences. */
  name: string;
  /** "product.valuechainplus.com". */
  address: string;
  status: DomainStatus;
}

/** An area the domain can have or not. The set is the app's: Test Script Queue only on Quality Assurance, Kanban only on Development. */
export interface DomainModule {
  id: string;
  /** "Handoff Flows". */
  title: string;
  /** One line on what it is, with the domain's own name where it needs one. */
  description: string;
}

/** A group of pages on the Page access tab. With `module`, it locks while that module is off. */
export interface DomainPageAccessGroup extends Omit<PageAccessGroup, 'disabled' | 'note'> {
  /** The id of the module the pages belong to. */
  module?: string;
}

/** Another domain this one's Admins could post announcements to. */
export interface AnnouncementDomain {
  id: string;
  name: string;
  /** An inactive one can still be ticked; it shows its status beside its name. */
  status?: DomainStatus;
}

/** Where the domain's Admins can post announcements, beyond the domain itself. */
export interface DomainAnnouncements {
  /** "Announcements to other domains": off, they post to the domain only. */
  toOtherDomains: boolean;
  /** "All domains, including ones added later". */
  allDomains: boolean;
  /** The ticked domains' ids, when not all of them. */
  domains: readonly string[];
}

/** Everything the page saves. */
export interface DomainSettings {
  /** Each module, on or off, by id. */
  modules: Readonly<Record<string, boolean>>;
  /** Each page's access, by page id. */
  pageAccess: PageAccessValues;
  /** Days. Applies to new cycles only. */
  cycleLength: number;
  announcements: DomainAnnouncements;
}

export type DomainSettingsTab = 'modules' | 'page-access' | 'settings';

/** The two modules the page knows by id: Cycles (the cycle length follows it) and Handoff Flows (turning it off asks first). */
export const DOMAIN_SETTINGS_MODULES = { cycles: 'cycles', flows: 'flows' } as const;

export interface DomainSettingsPageProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'onChange'> {
  domain: DomainSettingsDomain;
  /** The domain's modules, in order. */
  modules: readonly DomainModule[];
  /** The Page access tab's groups, in order. */
  pageAccessGroups: readonly DomainPageAccessGroup[];
  /** The other domains, for "Announcements to other domains". */
  otherDomains: readonly AnnouncementDomain[];
  /** What is saved. Controlled: after a save, pass the new settings. */
  settings: DomainSettings;
  /** The domain's own flows, for "Turn off Handoff Flows for Product?". */
  ownFlows?: number;
  /** Other domains' flows that pass through this one. */
  passingFlows?: number;
  /** AVs on a flow waiting at this domain's step: in the Deactivate question and the inactive banner. */
  waitingAVs?: number;
  /** Save Changes (after the Handoff Flows question, when Handoff Flows is turned off). Gets everything the page saves. May return a promise. */
  onSave: (next: DomainSettings) => void | Promise<unknown>;
  /** A save is in flight, when the app tracks it itself rather than returning a promise. */
  saving?: boolean;
  /** Leave for the Domains list: ←, or Cancel. Asked first when there are unsaved changes. */
  onLeave: () => void;
  /** The red question was answered Deactivate. May return a promise. */
  onDeactivate: () => void | Promise<unknown>;
  /** Activate domain was pressed. May return a promise. */
  onActivate: () => void | Promise<unknown>;
  /** Whether there are unsaved changes, and how many, each time that changes: for the app's own leave question. */
  onDirtyChange?: (dirty: boolean, changes: number) => void;
  /** Controlled: the tab that is showing. */
  tab?: DomainSettingsTab;
  /** Uncontrolled: the tab to start on. Default Modules. */
  defaultTab?: DomainSettingsTab;
  onTabChange?: (tab: DomainSettingsTab) => void;
  /** The ← control's name: where it goes. */
  backLabel?: string;
}

const TABS: { key: DomainSettingsTab; label: string }[] = [
  { key: 'modules', label: 'Modules' },
  { key: 'page-access', label: 'Page access' },
  { key: 'settings', label: 'Settings' },
];

const CLOSED: PageAccess = { admin: false, user: false };
const MODULE_OFF_NOTE = 'Off when you save. Nothing in it is deleted.';

/* ------------------------------------------------------------------ */
/* Copy                                                                */
/* ------------------------------------------------------------------ */

/** "Product’s", "Besa Digital Funnels’". */
const possessive = (name: string) => (/s$/i.test(name) ? `${name}’` : `${name}’s`);

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** The Handoff Flows question's message (Figma: "Turn off Handoff Flows for Product?"). */
const turnOffFlowsMessage = (name: string, own: number, passing: number) => {
  const route = [
    own > 0 && `${possessive(name)} ${own} ${plural(own, 'flow', 'flows')}`,
    passing > 0 &&
      (passing === 1
        ? '1 flow of another domain that passes through it'
        : `${passing} flows of other domains that pass through it`),
  ].filter(Boolean);
  return (
    `No new AV can start a flow that has ${name} on its route${route.length ? `: ${route.join(', and ')}` : ''}. ` +
    `AVs already on a flow finish their route. ${possessive(name)} Admins lose the Handoff Flows page. ` +
    'Nothing is deleted: the flows work again when Handoff Flows is turned back on.'
  );
};

/** The Deactivate question's message (Figma: "Deactivate Product?"). */
const deactivateMessage = (name: string, waiting: number) => {
  const wait =
    waiting > 0
      ? `, and the ${waiting} ${plural(waiting, 'AV', 'AVs')} on a flow at ${possessive(name)} step ${plural(waiting, 'waits', 'wait')} there until it’s active again`
      : '';
  return (
    `Admins and Users can’t open ${name}, and it leaves their domain switcher. ` +
    `Flows with ${name} on their route stop taking new AVs${wait}. ` +
    'Its AVs, members, flows and settings are kept, and it comes back as it was when you activate it.'
  );
};

/** The inactive banner's message. */
const inactiveMessage = (waiting: number) =>
  'Admins and Users can’t open it, and it isn’t in their domain switcher.' +
  (waiting > 0 ? ` ${waiting} ${plural(waiting, 'AV', 'AVs')} on a flow ${plural(waiting, 'waits', 'wait')} at its step until it’s active again.` : '') +
  ' Its AVs, members and settings are kept, and you can still change its settings here.';

/* ------------------------------------------------------------------ */
/* The draft                                                           */
/* ------------------------------------------------------------------ */

/** What is being edited: the settings, with the cycle length as typed. */
interface Draft {
  modules: Record<string, boolean>;
  pageAccess: Record<string, PageAccess>;
  cycleLength: string;
  announcements: { toOtherDomains: boolean; allDomains: boolean; domains: string[] };
}

const toDraft = (s: DomainSettings): Draft => ({
  modules: { ...s.modules },
  pageAccess: { ...s.pageAccess },
  cycleLength: String(s.cycleLength),
  announcements: { ...s.announcements, domains: [...s.announcements.domains] },
});

interface Scope {
  modules: readonly DomainModule[];
  groups: readonly DomainPageAccessGroup[];
  otherDomains: readonly AnnouncementDomain[];
}

/** Each switch, tick and value that differs from what is saved. A list that is switched off counts only the switch. */
function countChanges(saved: DomainSettings, draft: Draft, { modules, groups, otherDomains }: Scope): number {
  let n = 0;
  for (const m of modules) if (Boolean(draft.modules[m.id]) !== Boolean(saved.modules[m.id])) n++;
  for (const g of groups)
    for (const p of g.pages) {
      const now = draft.pageAccess[p.id] ?? CLOSED;
      const was = saved.pageAccess[p.id] ?? CLOSED;
      if (now.admin !== was.admin) n++;
      if (!p.adminsOnly && now.user !== was.user) n++;
    }
  if (draft.cycleLength !== String(saved.cycleLength)) n++;
  const a = draft.announcements;
  const b = saved.announcements;
  if (a.toOtherDomains !== b.toOtherDomains) n++;
  if (a.toOtherDomains) {
    if (a.allDomains !== b.allDomains) n++;
    if (!a.allDomains) for (const d of otherDomains) if (a.domains.includes(d.id) !== b.domains.includes(d.id)) n++;
  }
  return n;
}

const validCycleLength = (text: string) => /^\d+$/.test(text) && Number(text) >= 1;

/** The draft as settings to save. A list that is switched off keeps what was saved. */
const toSettings = (draft: Draft, saved: DomainSettings): DomainSettings => ({
  modules: { ...saved.modules, ...draft.modules },
  pageAccess: { ...draft.pageAccess },
  cycleLength: validCycleLength(draft.cycleLength) ? Number(draft.cycleLength) : saved.cycleLength,
  announcements: draft.announcements.toOtherDomains
    ? { ...draft.announcements, domains: [...draft.announcements.domains] }
    : { ...saved.announcements, toOtherDomains: false },
});

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === 'object' && value !== null && typeof (value as PromiseLike<unknown>).then === 'function';

type Asking = 'flows' | 'leave' | 'deactivate' | null;
type Pending = 'save' | 'deactivate' | 'activate' | null;

const INTRO = 'text-body-md-regular text-text-secondary';
/* Figma's grey for a footnote or a hint under a section (review of #571, 9 Dec 2026). */
const FOOTNOTE = 'text-body-sm-regular text-text-secondary';
const SECTION_HEADING = 'text-body-sm-semibold';

export function DomainSettingsPage({
  className,
  domain,
  modules,
  pageAccessGroups,
  otherDomains,
  settings,
  ownFlows = 0,
  passingFlows = 0,
  waitingAVs = 0,
  onSave,
  saving: savingProp = false,
  onLeave,
  onDeactivate,
  onActivate,
  onDirtyChange,
  tab,
  defaultTab = 'modules',
  onTabChange,
  backLabel = 'Back to Domains',
  ...props
}: DomainSettingsPageProps) {
  const { name } = domain;
  const active = domain.status === 'active';
  const prefix = React.useId();

  /* One draft for all three tabs. When the saved settings change (a save landed, or they loaded late) a draft with no edits
     follows them; a draft with edits keeps them. */
  const [draft, setDraft] = React.useState(() => toDraft(settings));
  const [base, setBase] = React.useState(settings);
  const scope: Scope = { modules, groups: pageAccessGroups, otherDomains };
  if (base !== settings) {
    setBase(settings);
    if (countChanges(base, draft, scope) === 0) setDraft(toDraft(settings));
  }

  const changes = countChanges(settings, draft, scope);
  const dirty = changes > 0;

  const [ownTab, setOwnTab] = React.useState<DomainSettingsTab>(defaultTab);
  const current = tab ?? ownTab;
  const selectTab = (key: string) => {
    const next = key as DomainSettingsTab;
    if (tab === undefined) setOwnTab(next);
    onTabChange?.(next);
  };

  const [asking, setAsking] = React.useState<Asking>(null);
  const [pending, setPending] = React.useState<Pending>(null);
  const saving = savingProp || pending === 'save';

  /** Runs an action the app may answer with a promise: spins while it is pending, then `done` if it resolved. */
  const run = (kind: Exclude<Pending, null>, action: () => void | Promise<unknown>, done?: () => void) => {
    const result = action();
    if (!isThenable(result)) {
      done?.();
      return;
    }
    setPending(kind);
    Promise.resolve(result).then(
      () => {
        setPending(null);
        done?.();
      },
      /* Failed: the app says so (a toast). The edits stay and a question stays open, to be tried again or cancelled. */
      () => setPending(null),
    );
  };

  /* The dirty report, each time it changes, through a ref so a fresh callback each render does not re-fire it. */
  const report = React.useRef(onDirtyChange);
  React.useEffect(() => {
    report.current = onDirtyChange;
  });
  React.useEffect(() => {
    report.current?.(dirty, changes);
  }, [dirty, changes]);

  /* Unsaved changes: the browser asks before the tab is closed or reloaded. Moves inside the app are the app's (`onDirtyChange`). */
  React.useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  /* ---- What the draft says ---- */
  const cyclesModule = modules.find((m) => m.id === DOMAIN_SETTINGS_MODULES.cycles);
  const cyclesOn = !cyclesModule || Boolean(draft.modules[cyclesModule.id]);
  const cyclesTitle = cyclesModule?.title ?? 'Cycles';
  const flowsId = DOMAIN_SETTINGS_MODULES.flows;
  const turningOffFlows = Boolean(settings.modules[flowsId]) && modules.some((m) => m.id === flowsId) && !draft.modules[flowsId];
  const announce = draft.announcements;
  const announceValid = !announce.toOtherDomains || announce.allDomains || otherDomains.some((d) => announce.domains.includes(d.id));
  const canSave = dirty && validCycleLength(draft.cycleLength) && announceValid;

  const tableGroups: PageAccessGroup[] = pageAccessGroups.map(({ module, ...group }) => {
    const owner = module ? modules.find((m) => m.id === module) : undefined;
    if (!owner || draft.modules[owner.id]) return group;
    return {
      ...group,
      disabled: true,
      note: `${owner.title} is off for ${name}. Turn it on in Modules to choose who opens these pages.`,
    };
  });

  /* ---- Edits ---- */
  const setModule = (id: string, on: boolean) => setDraft((d) => ({ ...d, modules: { ...d.modules, [id]: on } }));
  const setAccess = (id: string, role: keyof PageAccess, open: boolean) =>
    setDraft((d) => ({ ...d, pageAccess: { ...d.pageAccess, [id]: { ...(d.pageAccess[id] ?? CLOSED), [role]: open } } }));
  const setAnnouncements = (patch: Partial<Draft['announcements']>) =>
    setDraft((d) => ({ ...d, announcements: { ...d.announcements, ...patch } }));
  const tickDomain = (id: string, ticked: boolean) =>
    setDraft((d) => ({
      ...d,
      announcements: {
        ...d.announcements,
        domains: ticked ? [...d.announcements.domains.filter((x) => x !== id), id] : d.announcements.domains.filter((x) => x !== id),
      },
    }));

  /* ---- Answers ---- */
  const save = () => run('save', () => onSave(toSettings(draft, settings)), () => setAsking(null));
  const pressSave = () => {
    if (!canSave || saving) return;
    if (turningOffFlows) setAsking('flows');
    else save();
  };
  const leave = () => {
    if (dirty) setAsking('leave');
    else onLeave();
  };
  const confirmLeave = () => {
    setAsking(null);
    setDraft(toDraft(settings));
    onLeave();
  };
  const pressStatus = () => {
    if (pending === 'activate') return;
    if (active) setAsking('deactivate');
    else run('activate', onActivate);
  };

  const panels: Record<DomainSettingsTab, () => React.ReactNode> = {
    modules: () => (
      <div className="flex flex-col gap-2">
        <p className={INTRO}>
          Turn whole areas on or off for {name}. Turning one off hides it; nothing in it is deleted, and it comes back as it was.
        </p>
        <ul>
          {modules.map((m) => (
            <li key={m.id}>
              <ModuleRow
                title={m.title}
                description={m.description}
                checked={Boolean(draft.modules[m.id])}
                onChange={(on) => setModule(m.id, on)}
                note={settings.modules[m.id] && !draft.modules[m.id] ? MODULE_OFF_NOTE : undefined}
                disabled={saving}
              />
            </li>
          ))}
        </ul>
      </div>
    ),
    'page-access': () => (
      <div className="flex flex-col gap-4">
        <p className={INTRO}>
          Admins open every page unless you turn it off here. Users open only the pages you turn on. Super Admins open every page.
        </p>
        <PageAccessTable
          groups={tableGroups}
          values={draft.pageAccess}
          onChange={setAccess}
          disabled={saving}
          caption={`Page access for ${name}`}
        />
        <p className={FOOTNOTE}>Page access opens or hides a page. It doesn’t change what anyone can do on it.</p>
      </div>
    ),
    settings: () => (
      <div className="flex flex-col gap-6">
        <p className={INTRO}>How the areas you turned on work in {name}.</p>
        {/* A fieldset named by its heading. While Cycles is off it is disabled: the heading and the label grey with the field,
            as labels of a control that is off; the helper, which says why, stays readable. */}
        <fieldset
          disabled={!cyclesOn || saving}
          aria-labelledby={`${prefix}-cycles`}
          className="flex flex-col gap-3 border-b border-stroke-subtle pb-6"
        >
          <h2 id={`${prefix}-cycles`} className={cn(SECTION_HEADING, cyclesOn ? 'text-text-primary' : 'text-text-disabled')}>
            {cyclesTitle}
          </h2>
          <Field
            size="lg"
            label={
              <span className={cyclesOn ? undefined : 'text-text-disabled'}>
                Cycle length
                {/* The unit is drawn in the field and hidden from screen readers, so the name carries it. */}
                <span className="sr-only"> in days</span>
              </span>
            }
            helper={
              cyclesOn
                ? 'Applies to new cycles only.'
                : `Applies to new cycles only. ${cyclesTitle} is off for ${name}: turn it on in Modules to change this.`
            }
          >
            <Input
              className="w-40"
              inputMode="numeric"
              maxLength={3}
              value={draft.cycleLength}
              disabled={!cyclesOn || saving}
              trailingIcon={<span className="text-body-sm-regular">days</span>}
              onChange={(event) => {
                const cycleLength = event.target.value.replace(/\D/g, '');
                setDraft((d) => ({ ...d, cycleLength }));
              }}
              /* A length that is empty or 0 goes back to what is saved when the field is left. */
              onBlur={() => {
                if (!validCycleLength(draft.cycleLength)) setDraft((d) => ({ ...d, cycleLength: String(settings.cycleLength) }));
              }}
            />
          </Field>
        </fieldset>
        <section className="flex flex-col" aria-labelledby={`${prefix}-announcements`}>
          <h2 id={`${prefix}-announcements`} className={cn(SECTION_HEADING, 'text-text-primary')}>
            Announcements
          </h2>
          <ModuleRow
            title="Announcements to other domains"
            description={`${possessive(name)} Admins can also post to domains you choose. Off: they post to ${name} only.`}
            checked={announce.toOtherDomains}
            onChange={(toOtherDomains) => setAnnouncements({ toOtherDomains })}
            disabled={saving}
          />
          {announce.toOtherDomains && (
            <fieldset disabled={saving} aria-labelledby={`${prefix}-post-to`} className="flex flex-col pt-5">
              <p id={`${prefix}-post-to`} className={cn(SECTION_HEADING, 'text-text-primary')}>
                Domains {possessive(name)} Admins can post to
              </p>
              <div className="flex flex-col items-start pt-1">
                <Checkbox
                  label="All domains, including ones added later"
                  checked={announce.allDomains}
                  onChange={(allDomains) => setAnnouncements({ allDomains })}
                  size="md"
                  className="-ml-2.5 border-b border-stroke-subtle"
                />
                {otherDomains.map((d) => (
                  <Checkbox
                    key={d.id}
                    label={
                      <span className="inline-flex items-center gap-2">
                        {d.name}
                        {d.status === 'inactive' && <DomainStatusTag status="inactive" />}
                      </span>
                    }
                    /* "All domains" takes in every one: they show ticked, and are not chosen one by one. */
                    checked={announce.allDomains || announce.domains.includes(d.id)}
                    disabled={announce.allDomains}
                    onChange={(ticked) => tickDomain(d.id, ticked)}
                    size="md"
                    className="-ml-2.5"
                  />
                ))}
              </div>
              <p className={cn(FOOTNOTE, 'pt-1')}>
                Only the domains ticked here. “All domains” takes in the ones added later too; otherwise a new domain isn’t included
                until it’s ticked. An inactive domain can be ticked; its people see the posts once it’s active.
              </p>
            </fieldset>
          )}
        </section>
      </div>
    ),
  };

  return (
    <div className={cn('flex min-w-0 flex-col font-sans', className)} {...props}>
      <PageTitle size="sm" title={name} onBack={leave} backLabel={backLabel} />
      <div className="px-8 pb-8">
        <div className="flex max-w-220 flex-col">
          <div className="flex flex-wrap items-center gap-3">
            <DomainStatusTag status={domain.status} />
            <span className="min-w-0 truncate text-body-md-regular text-text-secondary">{domain.address}</span>
            {/* One button that changes its words, so it is the same element either way and keeps focus when the status changes. */}
            <Button
              type="button"
              className="ml-auto"
              variant={active ? 'critical-secondary' : 'primary'}
              loading={pending === 'activate'}
              onClick={pressStatus}
            >
              {active ? 'Deactivate domain' : 'Activate domain'}
            </Button>
          </div>

          {/* Always in the page, so the banner is announced when the domain is deactivated here. */}
          <div aria-live="polite">
            {!active && (
              <Banner tone="info" title={`${name} is inactive`} className="mt-4">
                {inactiveMessage(waitingAVs)}
              </Banner>
            )}
          </div>

          <div className="mt-4 min-w-0 rounded-md bg-surface-elevated">
            <div className="px-6 pt-3">
              {/* The row scrolls in its own box on a narrow screen; the 4 of padding, taken back by the margin, keeps a tab's focus ring. */}
              <div className="-m-1 overflow-x-auto p-1">
                <Tabs
                  tabs={TABS}
                  value={current}
                  onChange={selectTab}
                  idPrefix={prefix}
                  aria-label={`${name} settings`}
                  className="w-max min-w-full"
                />
              </div>
            </div>
            {TABS.map(({ key }) => (
              <div
                key={key}
                role="tabpanel"
                tabIndex={0}
                id={tabPanelId(prefix, key)}
                aria-labelledby={tabId(prefix, key)}
                hidden={key !== current}
                className="px-6 pt-6 pb-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stroke-focused"
              >
                {key === current && panels[key]()}
              </div>
            ))}
            <SaveBar
              className="border-t border-stroke-subtle px-6 py-4"
              changes={changes}
              canSave={canSave}
              loading={saving}
              onSave={pressSave}
              onCancel={leave}
            />
          </div>
        </div>
      </div>

      <Modal
        open={asking === 'flows'}
        onClose={() => setAsking(null)}
        title={`Turn off Handoff Flows for ${name}?`}
        description={turnOffFlowsMessage(name, ownFlows, passingFlows)}
        actions={{ confirm: { label: 'Turn off Handoff Flows', onClick: save, loading: saving } }}
      />
      <Modal
        open={asking === 'deactivate'}
        onClose={() => setAsking(null)}
        tone="critical"
        title={`Deactivate ${name}?`}
        description={deactivateMessage(name, waitingAVs)}
        actions={{
          confirm: { label: 'Deactivate', onClick: () => run('deactivate', onDeactivate, () => setAsking(null)), loading: pending === 'deactivate' },
        }}
      />
      <ConfirmModal open={asking === 'leave'} onClose={() => setAsking(null)} onConfirm={confirmLeave} {...confirmations.leavePage()} />
    </div>
  );
}
DomainSettingsPage.displayName = 'DomainSettingsPage';
