---
plan: agent-readable-profile
status: in-progress
scope: [resume]
started: 2026-12-13
---

# Agent-readable profile

## Context

The site never says that the Forgejo forge is self-hosted and holds nearly all the code, and it does
not link the GitHub profile, which holds only a few public repositories. The page body and the
schema.org JSON-LD exist only after JavaScript runs, while most AI crawlers (GPTBot, ClaudeBot,
PerplexityBot) fetch HTML without executing it. They see a head and an empty `<div id="root">`.

## Goal

Every prerendered locale and view page carries its full résumé body and one ProfilePage JSON-LD in
the static HTML. The page visibly states the self-hosted forge and links GitHub.

## Decisions

| Decision | Choice | Why |
|---|---|---|
| Static body and JSON-LD | Prerender at build through `@cjournois/vite-seo-ts` `seo({ ssrEntry })` | Major AI crawlers do not run JS ([Vercel](https://vercel.com/blog/the-rise-of-the-ai-crawler)); Google accepts static or rendered JSON-LD ([Google](https://developers.google.com/search/docs/guides/generate-structured-data-with-javascript)). The shared package already does this, and resume duplicated part of it by hand |
| Schema | `ProfilePage` with `mainEntity` Person: name, description, image, `sameAs` (GitHub, Forgejo, LinkedIn) | The properties Google documents ([ProfilePage](https://developers.google.com/search/docs/appearance/structured-data/profile-page)); the WebPage duplicate and the placeholder `estimatedSalary` are dropped |
| Self-hosting fact | Visible text in the Dramble project, mirrored by `sameAs` | Markup must match visible content ([policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)); hidden or sr-only text written for bots is spam ([spam policies](https://developers.google.com/search/docs/essentials/spam-policies)) |
| llms.txt, Markdown twins, rel=me | Not built | Google ignores them ([AI features](https://developers.google.com/search/docs/appearance/ai-features)), and there is no verified evidence that another major crawler reads them |
| robots.txt | Unchanged allow-all | Already admits OAI-SearchBot ([OpenAI bots](https://developers.openai.com/api/docs/bots)) |
| Person/ProfilePage builders in the library | Not now | 0.1.0 `jsonLd` accepts any object, and resume is the only Person consumer. Extract them once a second site needs them |
| JSON-LD source | Build only, from raw `resume.json`; the client injects none | Crawlers read each URL's static HTML. One source avoids two diverging copies, and the config bundler cannot load the client's merge code (aliases, virtual module) |
| Client start | `hydrateRoot` over prerendered markup, `createRoot` otherwise | Keeps the static body on screen with no flash of the loading state |

## Phases

| # | Phase | Ships |
|---|---|---|
| 01 | [01-forge-and-github.md](01-forge-and-github.md) | GitHub link, visible self-hosted forge sentence, forge URL on the PDF; `just test` |
| 02 | [02-static-profile-json-ld.md](02-static-profile-json-ld.md) | Build on `seo()`; ProfilePage JSON-LD in static heads; build output check |
| 03 | [03-static-body.md](03-static-body.md) | SSR body in every prerendered page, hydrated on the client; build output + e2e |

## Out of scope

- llms.txt, `.md` twins, `rel="me"`, AI-bot robots lines (no evidence they are used).
- Typed `person()`/`profilePage()` in `@cjournois/vite-seo-ts` (extract once a second consumer exists).

---

> **On completion:** update the affected `docs/components/*.md`, update
> `docs/architecture.md` if components or data flow changed, then **delete this
> whole plan folder**. The commit is the archive.
