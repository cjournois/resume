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
| `public/data/<locale>/resume.json` | Per-locale content; discovered at build time |
| `vite.config.js` | Build config |
| `vite.plugins.js` | Locale enumeration (`virtual:resume-locales`), sitemap, robots, asset copy |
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
| `dist/` | Vite build output (includes `sitemap.xml`, `robots.txt`, `<locale>/index.html`, `public/data/*`, assets, and a `.gz` twin of each text file) |
| Container image | `registry.journois.com/cjournois/resume:latest` |

## Runtime shape

Single nginx process serving `dist/` on port 8080. No env vars consumed at runtime. Healthcheck path is `/` (used by the Helm probe).

Caching: Vite's hashed output lives in `dist/static/` and is served `immutable` for a year. Everything else (`index.html`, `data/*.json`, `assets/` logos) is `no-cache`, so browsers revalidate by ETag and pick up a redeploy on the next load. Keep unhashed files out of `static/`.

Compression: the build writes a gzip twin (`.gz`) beside every text file that shrinks, and nginx serves it through `gzip_static` with `Vary: Accept-Encoding`. Nothing compresses at request time, so a file added to `dist/` after the Vite build goes out uncompressed.

## Printing

The print layout targets two A4 pages (`@page` in `src/globals.css`); cards flatten through `src/component/ui/resume-card.tsx`. On `beforeprint` the page title becomes `ui.json` `page.printTitle` with `{name}` as the short name (`C. Journois - Resume`), so the browser's suggested PDF file name follows the locale; `afterprint` restores the SEO title.

## Adding a locale

1. Create `public/data/<code>/resume.json`, `ui.json` and `skills-categories.json` (copy `en/` and translate; every `ui.json` key is required).
2. Build — the `virtual:resume-locales` plugin picks it up automatically; no code change needed.
