---
component: resume
status: active
depends_on: []
---

# resume

React + Vite single-page résumé site. Multi-locale, fully static. Production image is nginx serving the built `dist/`.

> Part of: [architecture.md](../architecture.md#components)

## Key files

| Path | Purpose |
|---|---|
| `src/` | App code (React 19 + TS) |
| `public/data/<locale>/resume.json` | Per-locale content (the master); discovered at build time |
| `public/data/<locale>/views/<view>.json` | Per-role views of the master; discovered at build time |
| `vite.config.js` | Build config |
| `vite.plugins.js` | Locale and view enumeration (`virtual:resume-locales`), asset copy, and the route list (`resumeRoutes`) handed to `@cjournois/vite-seo-ts`, which writes the per-locale and per-view pages, sitemap, robots and `.gz` twins |
| `src/prerender.tsx` | Build-time SSR entry: renders each route's body for the prerendered pages |
| `Containerfile` | Multi-stage: Vite build → nginx |
| `postcss.config.js`, `src/globals.css` | Styling pipeline (Tailwind v4 theme lives in `globals.css`) |
| `eslint.config.js`, `biome.json` | Lint configs (`bun run lint` runs Biome, then ESLint) |
| `test/` | Bun tests |
| `e2e/`, `playwright.config.ts` | UI e2e tier (Playwright against a Vite dev server on port 4311) |
| `bench/first-load.ts` | First-load benchmark (`just bench`) |
| `build/nginx/default.conf` | nginx config baked into the image |

## Commands

Run via the root justfile (`just lint`, `just test`, `just build` — each iterates every unit's justfile), or from `services/resume` to run this service alone (what its CI does). `just test` runs the Bun suites then the `e2e-ui` Playwright tier; `just test-coverage` runs the Bun suites only, and CI runs `e2e-ui` as its own step. Dev server is service-local: `cd services/resume && bun start`. `just bench` there builds with the production `VITE_SITE_URL` and measures a first load through the pinned nginx image and `build/nginx/default.conf` (wire bytes, latency, nginx CPU and memory); it needs Docker.

## Build-time inputs

| Var | Effect |
|---|---|
| `VITE_SITE_URL` | Origin for sitemap/robots and the per-locale `index.html` heads. Defaults to `https://cjournois.com` in the `Containerfile`; empty → none emitted. |
| `NODE_ENV` / Vite mode | Drives `.env` / `.env.production` loading |

`docker compose up` from the project root builds the image with the `Containerfile`'s default `VITE_SITE_URL`.

## Output

| Artifact | Where |
|---|---|
| `dist/` | Vite build output (includes `sitemap.xml`, `robots.txt`, `<locale>/index.html`, `<locale>/<view>/index.html`, `public/data/*`, assets, and a `.gz` twin of each text file) |
| Container image | `registry.journois.com/cjournois/resume:latest` |

## Static HTML for crawlers

AI crawlers such as GPTBot, ClaudeBot and PerplexityBot do not run JavaScript, so every prerendered page (`/`, `/<locale>`, `/<locale>/<view>`) carries its full résumé body. `/` holds the default locale (masterdata default, else `en`), is canonical to `/<default>` and stays out of the sitemap; since its path names no locale, the client renders it fresh and then picks the visitor's locale. `src/prerender.tsx` renders `<App>` at build time with data read from `public/`, using the same loader as the browser (`loadInitialRoute` with a file-reading fetch). `src/mount.tsx` then calls `hydrateRoot` when `#root` already has markup for a locale path and `createRoot` otherwise (dev server, `/`). A data failure falls back to a client render. `test/mount.test.tsx` hydrates real prerendered markup and fails on any hydration error, so server and client render must stay deterministic: read `window`/`localStorage` only in effects.

Each prerendered page also carries one schema.org `ProfilePage` JSON-LD whose `mainEntity` is the `Person`, with `sameAs` set to every `contact.social` URL (`src/util/seo/structured-data.ts`). It is built at build time only, from the raw `resume.json` (whose flat `skills` list becomes `knowsAbout`). The client injects none, so a page never carries two. No `llms.txt` or Markdown twin is published, since no major crawler is shown to read them.

## Runtime shape

Single nginx process serving `dist/` on port 8080. No env vars consumed at runtime. Healthcheck path is `/` (used by the Helm probe).

Caching: Vite's hashed output lives in `dist/static/` and is served `immutable` for a year. Everything else (`index.html`, `data/*.json`, `assets/` logos) is `no-cache`, so browsers revalidate by ETag and pick up a redeploy on the next load. Keep unhashed files out of `static/`.

Compression: the build writes a gzip twin (`.gz`) beside every text file that shrinks, and nginx serves it through `gzip_static` with `Vary: Accept-Encoding`. Nothing compresses at request time, so a file added to `dist/` after the Vite build goes out uncompressed.

## Printing

The print layout targets two A4 pages (`@page` in `src/globals.css`), one column, and a PDF text layer that reads like the page, for recruiters, ATS parsers and LLM screeners alike (evidence: `docs/research/resume-print-pdf.md` in the workspace). Cards flatten through `src/component/ui/resume-card.tsx`; skills print as one `Category: a, b, c` line each, education as one line per entry.

- **Fonts.** `src/brand.css` points `--cj-font-sans` at static Geist instances in `src/fonts/`. The library's variable Geist embeds as Type 3 in a Chrome PDF and its text layer loses the spaces in semibold text. Regenerate the instances from the library's variable file with `uvx --with brotli --from fonttools fonttools varLib.instancer --static <variable.woff2> wght=<400|500|600|700>`, then `pyftsubset --unicodes="U+0000-024F,U+2000-206F,U+20AC,U+2122,U+2190-21FF,U+2212" --layout-features='*' --flavor=woff2`.
- **Sizes and spacing.** Body, bullets and the profile at 10 pt (the profile full width), the headline at 11 pt, job and project titles at 14 px semibold in ink, so a title is never smaller than the body. No printed text under 8 pt, and no letter-spacing in print: tracked glyphs split or merge words in text extraction. Bullets hang (`list-outside`); date ranges use an en dash.
- **Colour.** One dark blue accent, never a light one: the name prints in `--resume-print-name` (`#1f3a5f`, 11.5:1 on white) and section titles in `--resume-print-accent` (`#2f5d8a`, 6.9:1), both in `src/brand.css`; body text stays near-black. A light blue measures under 2:1 and fades on a black-and-white printer.
- **Page breaks.** Only Experience may run across the page break, and only between whole roles (`ResumeCard`); Education, Languages, Skills and Side projects are `print:break-inside-avoid`. Each side project prints its first sentence only (`splitLeadSentence`), the rest stays on screen. That first sentence is the project line: what it is, its mechanism and guardrail, and at most one number with a denominator; side projects never name the employer, and employer work never cites them (evidence: `docs/research/agentic-side-projects.md` in the workspace).
- **Contact.** The printed line shows the site, email, phone grouped by `formatPhone` (`+33 7 68 21 25 80`), and the LinkedIn, GitHub or Forgejo addresses, separated by pipes; `telNote` stays on screen. `ui.json` `page.printAvatar` is off in every locale: no photo on paper.
- **Title.** On `beforeprint` the page title becomes `ui.json` `page.printTitle` with `{name}` as the full name (`Corentin Journois - CV`), so the browser's suggested PDF file name follows the locale; `afterprint` restores the SEO title. In a view the title gets the view label appended with `/` turned into `-` (`Corentin Journois - CV - DSI - CTO`), and the printed website link shows the view URL (`cjournois.com/fr/architect`), so a PDF points back to the page it was printed from.
- **Test.** `e2e/print.e2e.ts` prints every locale and view with `page.pdf` and fails on more than two pages, a Type 3 font, text under 8 pt, letter-spaced text, a section title, school or employer missing from the extracted text, a section other than Experience split across pages, or a role printed without its company.

A view's `summary` is the printed profile: keep it to 3-5 lines (about 450-530 characters).

Two flags keep a minor fact in `resume.json` without showing it: `printHidden` on a work entry keeps it on screen but off the PDF, and `hidden` on a work, education or side-project entry keeps it off both. The master still records every fact (LinkedIn mirrors the full record), so an entry is hidden, never deleted.

A language's `level` keeps LinkedIn's proficiency wording (`Professional working proficiency`, `Usage professionnel`), which the LinkedIn sync maps to its proficiency enum; an optional `cefr` (`B2`) is rendered after it, so a CEFR grade never breaks that mapping.

## LinkedIn keys

The `linkedin` keys are read only by the LinkedIn sync and never rendered: `linkedin.page` and `linkedin.name` on a work or education entry name its LinkedIn company or school page (`/company/<slug>/` or `/school/<slug>/`), `linkedin.image` on a side project points at `/assets/projects/<id>.<ext>`, and the top-level `linkedin.skills` and `linkedin.topSkills` (at most 5, each in `skills`) list the curated LinkedIn skills. They are identical in every locale; `assertResumeDataShape` in `src/util/resume/resume-skills-validate.ts` validates them.

## Views

A view is a role-specific reading of the master résumé, served at `/<locale>/<view>` (for example `/fr/architect`); `/<locale>` stays the full résumé. Job applications attach a PDF printed from a view.

**Views never add facts.** A view only rewords the headline (`about`) and `summary`, and reorders or hides entries. Dates, employers, titles held, skills and numbers always come from the master `resume.json`, which is also the only source the LinkedIn profile mirrors. Write a view's text from what the master already says.

`public/data/<locale>/views/<view>.json`:

| Key | Type | Effect |
|---|---|---|
| `label` | string, required | Name in the command menu profile entry and the print title |
| `about` | string, required | Replaces the headline |
| `summary` | string, required | Replaces the summary |
| `workOrder` | id[] | These work entries first, the rest in master order |
| `hide` | id[] | Drops these work or side-project entries, on screen and in print |
| `skillSectionsFirst` | section[] | These skill sections first |

Any other key, or an id or section the master does not have, fails the load (`src/util/resume/resume-view.ts`). Every `work[]` and `sideProjects[]` entry carries a kebab-case `id`, the same in every locale (`test/resume-content.test.ts` checks it). Ship a view in every locale under the same file name.

Routing: the first path segment is the locale, the second a view known for that locale; an unknown second segment is dropped from the URL. When the path names a view, its locale wins over the stored and browser locale. Changing the language keeps the view.

Build: each view gets `dist/<locale>/<view>/index.html` with its own title, description and canonical, plus `<meta name="robots" content="noindex">`; views stay out of `sitemap.xml`.

## Command menu

The command menu (⌘J / Ctrl+J) holds one cycling entry per setting, labelled with the current value: theme (light ↔ dark), language (cycles locales), profile (full → each view → full), and the skills-details toggle. Each entry's search keywords include every value it can take. Strings live in `ui.json` `command` / `commandKeywords`.

## Adding a view

1. Create `public/data/<code>/views/<view>.json` in every locale.
2. Build: the `virtual:resume-locales` plugin exposes it as `RESUME_VIEWS`, and the command menu profile entry picks it up.

## Adding a locale

1. Create `public/data/<code>/resume.json`, `ui.json` and `skills-categories.json` (copy `en/` and translate; every `ui.json` key is required).
2. Build — the `virtual:resume-locales` plugin picks it up automatically; no code change needed.
