---
bump: minor
---
### `AVReferenceActions`, `AVPage`, `AVTable` — the AV reference actions, and "Passed Product Domain" (December 2026)

A new component, `AVReferenceActions`: the glyphs beside an Added Value's reference on its page, as Figma's `Page_Title` (Viewing AV Page
Title) draws them: the **Passed Product Domain** seal, **Copy link to task** (every AV; the tooltip says "Link copied" only once the clipboard has
taken it) and **View Jira issue counterpart** (a link to the AV's Jira issue in a new tab, for Development AVs that have one). Approved on
VCP-design-system#567 (9 Dec 2026). `AVPage` draws it through `header.referenceActions`. New icon: `arrow-square-out`.

The BESA Passed seal is now **Passed Product Domain** (decided 10 Dec 2026): `AVTable`'s row field is `productPassed` and the tooltip says
"Passed Product Domain". `besaPassed` still draws the seal and is deprecated; switch to `productPassed`.
