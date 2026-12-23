---
bump: minor
---
### `ProgressBar` — the track shows its full length in dark (December 2026)

In dark the empty track was 1.41:1 on a card, so in `BudgetTable` 60 of 120 read as a short line and an unset budget showed almost
nothing (#288). A new token, **`stroke.track`**, rings the track: slate-400 in dark (5.71:1 on `surface.elevated`), transparent in light,
where the track already shows. The ring is inset, so the fills keep their contrast against the track. Every `ProgressBar` gets it, so
`DomainBudgetSummary`, `PasswordStrength`, `GanttChart` and the rest change too, in dark only.
