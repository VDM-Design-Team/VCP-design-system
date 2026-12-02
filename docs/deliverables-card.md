# DeliverablesCard *(pattern)*

What an Added Value delivers: the links to it and the files attached.

Read off Figma's `Deliverables_Card` (`3234:10776`): View and Edit, for the Design and Development domains.

## Composed of

| Piece | Tier |
|---|---|
| `Icon` | atom |
| `IconButton` | atom |
| `DeliverableLink` | component |
| `DeliverableLinkForm` | component |
| `DomainLabel` | component |
| `Attachments` | component |
| `ConfirmModal` | component |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `DeliverablesCard` | The deliverables of an AV, on its page |
| `DetailCard` | The facts about the AV (its sibling in the right column) |
| `DescriptionSection` | The problem, solution and outcome text |

## The sections

**`domain` picks the sections; `mode` is `view` or `edit`.**

| | Sections |
|---|---|
| `design` | Links, Attachments |
| `development` | Video Links, Links, Attachments |

- **Viewing:** the lists and the files. A section with nothing in it is left out. The links open in a new tab.
- **A press on a file card opens the `AttachmentViewer`**, in view or edit: the file full screen, with the others a step away,
  zoom for an image, and a download (`onDownloadFile`).
- **Viewing, with `onManageFiles`:** a blue pencil beside Attachments, "Edit attachments", asks the page to open `AttachmentsModal` (add files, remove
  them, Upload), so files can change on the page without opening the edit page. The section shows even with no files yet ("No files attached yet.").
  The card adds or removes nothing itself.
- **Editing:** a blue + beside each links title opens the add form under it (`DeliverableLinkForm`: a URL and a title,
  "+ Add another link", Cancel and Add), and is dimmed while it is open. Each added link has a pencil and a bin
  (`DeliverableLink`), each file a ✕, and a drop area (`Dropzone`) sits under Attachments.

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `domain` | `'design' \| 'development'` | required | Picks the sections |
| `mode` | `'view' \| 'edit'` | required | |
| `links`, `videoLinks` | `{ id, title, url, domain }[]` | `[]` | `videoLinks` is Development only |
| `files` | `{ id, name, kind?, thumb?, src?, domain? }[]` | `[]` | An image shows its own thumbnail; `src` is the file the viewer shows |
| `onAddLinks` | `(section, links) => void` | — | `section` is `links` or `video`; `links` is every pair the form handed over |
| `onEditLink` | `(section, id, link) => void` | — | |
| `onRemoveLink` | `(section, id) => void` | — | |
| `onFiles`, `onRemoveFile`, `onDownloadFile` | | — | Files chosen or dropped, a ✕, and the viewer's download. The page uploads and downloads |
| `fileError`, `fileHint`, `fileAccept` | | — | The drop area's rejection message, types line and filter |
| `onManageFiles` | `() => void` | — | Viewing: the "Edit attachments" pencil beside Attachments. The page opens `AttachmentsModal` |
| `confirmRemove` | `boolean` | `false` | Editing: removing a link or a file asks first (`ConfirmModal`, "Are you sure you want to remove this link?"), and `onRemoveLink` / `onRemoveFile` fire only on Confirm. Off, they fire at once |
| `headingLevel` | `'h2' \| 'h3' \| 'h4'` | `h2` | The title's level |
| `className`, `ref`, rest | | | On the `<section>` |

## Tokens

`surface.elevated`, `radius.md`, 24 padding and 24 between sections; the title `title-sm-bold`, a section's title
`body-sm-medium`, 8 under it; a divider between links `stroke.subtle`. No new tokens.

## Accessibility

- A `<section>` named by its heading; each links section and Attachments has its own heading.
- The + is named "Add link" or "Add video link", 24 to look at and 40 to press. Viewing, the pencil is named "Edit attachments", the same size.
- **Focus never drops when a link is removed.** The bin goes with its link, so once the page has removed it, focus moves to the bin of the link that took its place, else the one before it, else the section's + (or the add form's first field while the form is open). If the person has already moved somewhere else, they are left there. Files do the same in `Attachments`.
- Everything else is the composed pieces': real inputs with messages, real links, real buttons.

## Don't

- **Don't upload from the card.** It reports the files; the page uploads them.
- **Don't offer the add forms in a view.** Pass `mode="view"`. To change files from a view, pass `onManageFiles` and open `AttachmentsModal`.
