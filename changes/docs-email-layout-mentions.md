---
bump: patch
---
### Docs — `EmailLayout` is no longer named as a template (December 2026)

`CLAUDE.md` and the comment in `src/templates/index.ts` listed `EmailLayout` as an example template. It was never built: the emails became a docs-only spec
(`docs/email-templates.md`, #404). `AppShell` is the only template. No code changes.
