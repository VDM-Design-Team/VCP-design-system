---
bump: patch
---
### Stories — play functions pass in a built Storybook, so Chromatic's UI Tests do too (December 2026)

Stories only; no component changes. Chromatic tests a production build of Storybook, and there Storybook does not
wrap renders and events in React's `act`, so a play function can start before effects have run. Fourteen story
files assumed they had: the dialog stories now wait for their dialog (`findByRole`), the PlanningTable drag stories
wait for the drop target to light up, `PersonalInfoForm`'s *Design* waits a frame before editing, and
`MultipartRow`'s *Edit Button* allows a sub-pixel difference in the title's width.
