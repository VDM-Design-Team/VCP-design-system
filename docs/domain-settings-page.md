# DomainSettingsPage *(pattern)*

The Super Admin's page for one domain: **←** back to the Domains list, the domain's **status and address** with **Deactivate domain**
(or **Activate domain**), and a card with three tabs, **Modules**, **Page access** and **Settings**, under **one save bar**. It goes in
`AppShell`'s `page` slot; the shell draws the sidebar, the top bar and the footer.

Built to Figma's domain page (VCP Pages - Flows → Domain Page, "Domain settings · VCP v2", node `2188:2118`, approved 3 Dec 2026) and
the FigJam flow Admin · 06 Domain settings. Part of the V2 Domains AV (VCP-14294, audit brief SA-D05).

## Composed of

| Piece | Tier |
|---|---|
| `Button` | atom |
| `Checkbox` | atom |
| `Input` | atom |
| `Banner` | component |
| `ConfirmModal` | component |
| `DomainStatusTag` | component |
| `Field` | component |
| `Modal` | component |
| `ModuleRow` | component |
| `PageAccessTable` | component |
| `PageTitle` | component |
| `SaveBar` | component |
| `Tabs` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `DomainSettingsPage` | One domain's page, opened from the Domains list by a Super Admin |
| `DomainsPage` | The Domains list itself |
| `SettingsPage` | A user's or an admin's own Settings |
| `ModuleRow`, `PageAccessTable`, `SaveBar` on their own | The same parts inside something else |

## The page, top to bottom

| Part | What it is |
|---|---|
| ← and the name | `PageTitle` `size="sm"`: the back arrow ("Back to Domains") and the domain's name as the `h1` |
| The strip | `DomainStatusTag`, the address, and on the right **Deactivate domain** (`critical-secondary`, red outlined) or **Activate domain** (`primary`) |
| The banner | Only for an inactive domain: an info `Banner`, "Besa Digital Funnels is inactive", with the AVs waiting at its step counted |
| **Modules** | An intro line, then a `ModuleRow` per module: title, line, switch. A module switched off but not saved says "Off when you save. Nothing in it is deleted." |
| **Page access** | An intro line, the `PageAccessTable` (Page / Admin / User, grouped), and a footnote. The Admin Panel and the Handoff Flows page are Admins only. A group whose module is off locks: "Cycles is off for Product. Turn it on in Modules to choose who opens these pages." |
| **Settings** | An intro line; **Cycles**: the cycle length in days (applies to new cycles only), locked while Cycles is off; **Announcements**: "Announcements to other domains", off by default, and when on, the domains the Admins can post to |
| The save bar | `SaveBar`: "N unsaved changes" or "No unsaved changes", Cancel, Save Changes. One bar for all three tabs |

## What it guarantees

| Moment | What the page does |
|---|---|
| Any edit | **Nothing changes until Save Changes.** One draft holds all three tabs, so switching tabs keeps the edits. The bar counts each switch, tick and value that differs from what is saved |
| Save Changes, Handoff Flows turned off | **Asks first**: "Turn off Handoff Flows for Product?", in the default (blue) tone, as nothing is lost. The message counts the flows it touches: the domain's own (`ownFlows`) and other domains' that pass through it (`passingFlows`). Its Cancel goes back with the change still unsaved; **Turn off Handoff Flows** saves |
| Cancel, or ←, with changes | **The system's leave question** (`ConfirmModal` with `confirmations.leavePage()`): "Are you sure you want to leave?". Its Cancel stays, with the changes; Confirm drops them and calls `onLeave` |
| Cancel, or ←, with no changes | Calls `onLeave`: no question |
| Changes, and the tab closes or reloads | The browser asks (`beforeunload`) |
| Deactivate domain | **Its own red question** ("Deactivate Product?"): `Modal`'s `critical` tone, no ✕, no click outside, a grey Cancel and a red **Deactivate**. The message counts the AVs on a flow waiting at the domain's step (`waitingAVs`). It applies **at once**, not with Save Changes |
| Activate domain | Applies at once, with no question |
| An inactive domain | Reads Inactive, says so in the banner, and **its settings can still be changed** |
| Announcements to other domains on | The list shows, none ticked to begin with. **Save Changes stays off until one is ticked.** "All domains, including ones added later" takes in every domain: they show ticked and locked |
| The cycle length | Digits only. Empty, it can't be saved; left empty, it goes back to what is saved |
| A save in flight | Save Changes spins; the switches, ticks and field lock; Cancel is off |

**Focus is never dropped.** Deactivate and Activate are one button that changes its words, so focus stays on it when the status
changes. Save Changes is off by `aria-disabled` and keeps focus after a save. Each question hands focus back to what opened it.

## What the app does

It is **controlled for the saved data and holds only the draft**. The app owns the domain, its settings, the status, the saves and
the toasts.

| Moment | What the app passes and does |
|---|---|
| Save Changes (after the Handoff Flows question, if it asked) | `onSave(next)`: `next` is everything the page saves (`DomainSettings`). A list that is switched off keeps what was saved. Return a promise and Save Changes spins until it settles |
| **Saved** | Pass the new `settings`, and show `toast(changesSaved())`, "Changes saved". The draft now matches, so the count goes to none |
| **The save fails** | Leave `settings` alone, so the edits stay, reject the promise, and show a critical toast (`changesNotSaved()`: "Changes not saved … your changes are still here — try again"). A Handoff Flows question that asked stays open |
| Deactivate | `onDeactivate()`. Return a promise: Deactivate spins, the question closes when it resolves and stays open when it rejects (the app says why). Then pass `status: 'inactive'` |
| Activate | `onActivate()`. Return a promise: the button spins. Then pass `status: 'active'` |
| ←, Cancel, or Confirm in the leave question | `onLeave()`: go to the Domains list |
| The sidebar, another domain | **The app asks**, with the same leave question, when `onDirtyChange` last said `true`. The browser's prompt only covers a closed or reloaded tab |

```tsx
<DomainSettingsPage
  domain={{ name: 'Product', address: 'product.valuechainplus.com', status }}
  modules={modules}                 // the app's set: Test Script Queue only on Quality Assurance; no Kanban module (below)
  pageAccessGroups={groups}         // { module: 'cycles' } locks a group while that module is off
  otherDomains={domains}
  settings={saved}
  ownFlows={3}
  passingFlows={2}
  waitingAVs={2}
  onSave={async (next) => {
    try { setSaved(await api.saveDomain(next)); toast(changesSaved()); }
    catch (error) { toast(changesNotSaved()); throw error; }
  }}
  onDeactivate={() => api.deactivate().then(() => setStatus('inactive'))}
  onActivate={() => api.activate().then(() => setStatus('active'))}
  onLeave={() => navigate('/domains')}
  onDirtyChange={(dirty) => setAskBeforeLeaving(dirty)}
/>
```

**The page knows two modules by id** (`DOMAIN_SETTINGS_MODULES`): `cycles` (the cycle length follows it) and `flows` (turning it off
asks first). Every other module is plain data. A Page access group follows any module through its `module` id.

**Development's Page access has a Kanban Board row** (Kanban K15, K16, decided 3 Dec 2026). It sits in the Cycles group, right
after Planning List, as in V2. The row is the app's data: pass `{ id: 'kanban-board', title: 'Kanban Board' }` in Development's
`cycles` group, and no other domain's. Both switches start On (K15): until a choice is saved, the app sends `'kanban-board': {
admin: true, user: true }` in `settings.pageAccess`, because the table shows a page with no value as off. A saved choice is always
kept. With Cycles off the row locks with the rest of the group and keeps its switches, so turning Cycles back on brings them back.
Admin Off or User Off hides the board from that role, and a link to it shows `AccessDenied`; Super Admins always open it. Stories:
*Page Access Development*, *Page Access Development Cycles Off* and *Page Access No Kanban Elsewhere*.

**There is no Kanban module** (Figma 04b, decided 9 Dec 2026). The Kanban Board is a Cycles page, so Development's Modules tab has
Product's seven rows, and its Cycles line names the board: "Cycles, the Planning List, the Kanban Board, the Gantt Chart and Cycle
Settings." Turning Cycles off locks the board with the rest of the group, as above.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `domain` | `{ name, address, status }` | required | `status` is `DomainStatusTag`'s: `active` or `inactive` |
| `modules` | `DomainModule[]` | required | `id`, `title`, `description`, in order |
| `pageAccessGroups` | `DomainPageAccessGroup[]` | required | `PageAccessTable`'s groups, with `module?` in place of `disabled` and `note` |
| `otherDomains` | `AnnouncementDomain[]` | required | `id`, `name`, `status?`: an inactive one says so beside its name |
| `settings` | `DomainSettings` | required | What is saved: `modules`, `pageAccess`, `cycleLength` (days), `announcements` (`toOtherDomains`, `allDomains`, `domains`) |
| `ownFlows` | `number` | `0` | The domain's own flows, in the Handoff Flows question |
| `passingFlows` | `number` | `0` | Other domains' flows that pass through it |
| `waitingAVs` | `number` | `0` | AVs on a flow waiting at its step: in the Deactivate question and the banner |
| `onSave` | `(next) => void \| Promise` | required | |
| `saving` | `boolean` | `false` | A save in flight, for an app that tracks it rather than returning a promise |
| `onLeave` | `() => void` | required | |
| `onDeactivate`, `onActivate` | `() => void \| Promise` | required | |
| `onDirtyChange` | `(dirty, changes) => void` | — | Each time either changes, and once on mount |
| `tab`, `defaultTab`, `onTabChange` | `'modules' \| 'page-access' \| 'settings'` | `modules` | Controlled or uncontrolled |
| `backLabel` | `string` | `Back to Domains` | The ← control's name |
| `className`, rest | | | On the wrapping `div` |

A count of 0 drops its clause rather than say "0 flows"; a count of 1 is said in the singular ("1 flow of another domain that passes
through it", "the 1 AV … waits there"). A name ending in s takes a bare apostrophe ("Besa Digital Funnels’ Admins"), as Figma writes it.

## Tokens

The content column is 880 wide (`max-w-220`), 32 in from the sides, as Figma draws it. The card is `surface.elevated` with `radius.md`;
its tabs and panels are 24 in, and the save bar sits under a `stroke.subtle` rule. Intro lines `body-md-regular` `text.secondary`;
footnotes `body-sm-regular` `text.secondary` (until 9 Dec 2026 the lighter `text.tertiary`; Figma draws them
`text/secondary`, found in the review of #571); section headings `body-sm-semibold` `text.primary`. The address is `body-md-regular`
`text.secondary`. Everything else is its pieces' own. No new tokens.

## Accessibility

- The domain's name is the page's `h1`; ← is a button named "Back to Domains". The tabs are named "Product settings", and each panel
  is labelled by its tab.
- Each module switch is named by its title and described by its line (`ModuleRow`); each Page access switch by its page and column
  ("Planning List User", `PageAccessTable`).
- The cycle length is named "Cycle length in days": the "days" drawn in the field is hidden from screen readers, and the name carries
  it, so it is said once. Its helper (why it is locked) describes it. While Cycles is off, the Cycles section is a disabled fieldset:
  its heading and label grey as labels of a control that is off; the helper stays readable.
- The domains to post to are a fieldset named "Domains Product’s Admins can post to"; an inactive domain's box is named with its
  status ("Besa Digital Funnels Inactive").
- The count in the save bar is a polite status, and describes Save Changes.
- The Handoff Flows question is a `dialog`; the leave question and the Deactivate question are `alertdialog`s (their message is announced).
  Each takes focus in and gives it back to what opened it.
- The inactive banner sits in a live region that is always in the page, so it is announced when the domain is deactivated here, and
  read in order when the page opens on an inactive domain.

## Don't

- **Don't save a switch on the spot here.** Everything waits for Save Changes, so the count and the leave question stay true.
- **Don't run Deactivate through Save Changes.** It applies at once, after its own question.
- **Don't ask a red question for Handoff Flows.** Nothing is lost; the answer is blue. The red one is Deactivate's.
- **Don't hardcode the modules.** The set is the app's, per domain; the page knows only `cycles` and `flows` by id.
- **Don't drop the edits when a save fails.** Leave `settings` as it was and say so in a critical toast.
- **Don't let the sidebar leave without asking.** Use `onDirtyChange`, and ask with `confirmations.leavePage()`.
- **Don't say "cycle" for a budget's quarter.** The cycle length is a planning cycle's, in days.
