# Backlog

Open work for this repo. See [architecture.md](architecture.md).

## Action items

- proposal: move the static Geist instances in `services/resume/src/fonts/` into `@cjournois/ui-components-ts` as an opt-in `fonts-static.css` export, so any app that prints gets a parseable PDF.
- `/fr` and `/en` switch language for a browser in the other language: `resolveResumeLocale` ranks the path last, and `test/locales.test.ts` asserts it. Decide whether an explicit path should win.

- After the AE cluster go-live (planned December 2026; the date stays out of the résumé), switch its achievement in both `resume.json` files from "now being built in phases" to past tense.
- After the agent-platform go-live (planned January 2027; the date stays out of the résumé), switch its achievement, the `summary` and the `ai-architect` and `dsi` views from "in its build phases" to past tense.

## Open plans

None.
