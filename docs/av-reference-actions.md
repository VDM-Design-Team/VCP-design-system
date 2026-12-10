# AVReferenceActions *(component)*

The glyphs beside an Added Value's reference on its page: the **Passed Product Domain** seal, **Copy link to task** and **View Jira issue counterpart**, in that order, 8 apart. `AVPage` draws it in its header, through `header.referenceActions`.

Built to Figma's `Page_Title` (Viewing AV Page Title) with its `Passed_Product_Domain_AV`, `_AV_Copy_Link` and `_AV_Jira_Link`. Drawn from the live app and approved on VCP-design-system#567 (9 Dec 2026).

## Composed of

| Piece | Tier |
|---|---|
| `Icon` | atom |
| `Tooltip` | atom |

Generated from the real imports — `npm test` fails if this list drifts.

## When to use

| Use | For |
|---|---|
| `AVReferenceActions` | Beside the reference on an Added Value's page (through `AVPage`'s `header.referenceActions`) |
| `AVTable`'s `productPassed` | The same seal in a row of the table |
| `CopyText` | A value that is itself copied on click, such as the reference in a table cell |

## What shows when

| Glyph | Prop | Shows | Tooltip |
|---|---|---|---|
| Passed Product Domain seal | `productPassed` | The AV has passed Product | "Passed Product Domain" |
| Copy link to task | `link` | Every AV, every domain | "Copy link to task", then "Link copied" |
| View Jira issue counterpart | `jiraHref` | **Development AVs only, once they have a Jira issue** (accepting in Development creates it) | "View Jira issue counterpart" |

The seal was the **BESA Passed** seal until 10 December 2026. BESA is now the Product domain, so it says "Passed Product Domain" (decided 10 Dec 2026).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `productPassed` | `boolean` | `false` | The green seal |
| `link` | `string` | — | The AV's link. Give it and Copy link shows |
| `onCopyLink` | `(link, copied) => void` | — | After a press, with whether copying worked |
| `copiedDuration` | `number` | `2000` | How long the tooltip says "Link copied", in ms |
| `jiraHref` | `string` | — | The AV's Jira issue; opens in a new tab |
| `className`, rest | | | On the wrapping `div` |

## Accessibility

- **Each glyph is a real control.** The seal is a button so its tooltip can be reached by keyboard; Copy link is a button; the Jira link is a link (`target="_blank"`, `rel="noopener noreferrer"`), named "View Jira issue counterpart (opens in a new tab)".
- **Said once.** Each tooltip is its control's name too, so it doesn't describe it again (`describe={false}`).
- **Copying never claims success falsely.** Only once the clipboard has taken the link do the tooltip and a polite live region say "Link copied"; if it refuses, the live region says "Couldn't copy the link".
- **40 to touch.** Each glyph is 20, and its pointer target is stretched to 40 without moving anything.
- **The seal's green is a known exception** (2.2:1 on white, decided 17 Nov 2026, as in `AVTable`); the word is in its tooltip and name.

## Don't

- **Don't pass `jiraHref` for an AV outside Development,** or before it has a Jira issue.
- **Don't call it the BESA seal.** It is the Passed Product Domain seal.
- **Don't draw these glyphs by hand in a page header.** Pass `header.referenceActions` to `AVPage`.
