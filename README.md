# cjournois/resume

Proprietary — Copyright (c) 2026 cjournois. All rights reserved. SPDX: `UNLICENSED`. See [LICENSE](./LICENSE) for terms.

Multi-locale résumé site built with React, Vite, and Tailwind; static data under `public/data/{locale}/`, production image served by nginx.

## Project structure

```
services/
  resume/         # React + Vite app, Containerfile, nginx config
packages/
  resume-helm/    # Helm chart published to git.journois.com
```

## Documentation

- [CLAUDE.md](CLAUDE.md) — compact project reference for agents and Claude Code
- [Architecture overview](docs/architecture.md)
- [Component docs](docs/components/) — `resume`, `resume-helm`
- [e2e harness](e2e/README.md)
- [Backlog](docs/backlog.md)

## Summary

- [Developer: Usage](#developer-usage)
- [Developer: Getting Started](#developer-getting-started)
- [Maintainer: Troubleshooting](#maintainer-troubleshooting)

---

## Developer: Usage

> Run the dev server locally, or build static assets for deployment. Locales are discovered at build time from `public/data/*/resume.json` (exposed to the app via `virtual:resume-locales`).

- **Development:** `cd services/resume && bun start` — Vite dev server (hot reload).
- **Production build:** `just build` — TypeScript project references, then Vite build into `dist/`. With `VITE_SITE_URL` set, the Vite plugins also emit `sitemap.xml`, `robots.txt` and one `<locale>/index.html` per locale (its own lang, title, description, canonical, hreflang and Open Graph tags) in `dist/`, and copy `public/data`, `public/assets`, and optional `public/robots.txt` into `dist/`.
- **Docker:** `just up` — builds the image from `Containerfile` and serves it detached on [http://localhost:8080](http://localhost:8080); `just down` stops it. The `Containerfile` defaults the `VITE_SITE_URL` build arg to `https://cjournois.com`, so every image bakes the production origin.

---

## Developer: Getting Started

### Requirements

- [mise](https://mise.jdx.dev/) — pins Bun and just (`mise.toml`)

### Development

- `just install` — Install dependencies
- `just lint` — Biome + ESLint, `helm lint`
- `just lint-fix` — Biome + ESLint with automatic fixes
- `just test` — `bun test`, the Playwright UI tier, chart render guards
- `just test-coverage` — Bun tests with coverage
- `cd services/resume && just mutation --mutate <file>` — Stryker mutation testing on one file
- `just e2e-install`, then `just e2e-full` — full stack on an ephemeral kind cluster
- `cd services/resume && bun start` — Vite dev server
- `just build` — Typecheck and production build
- `just up` — Build and serve the production image on [http://localhost:8080](http://localhost:8080)
- `just down` — Stop it

Optional: create a `.env` or `.env.production` with `VITE_SITE_URL=https://your.domain` so local production builds generate SEO files.

---

## Maintainer: Troubleshooting

> Notes for maintainers, issues, or to-do items

- **No sitemap or locale pages in `dist/`:** `VITE_SITE_URL` must be non-empty at build time; the image build defaults it, local builds read it from env files that Vite loads for the active mode.
- **Locales missing in the app:** Each locale needs `public/data/<code>/resume.json`; the virtual module lists only those folders.
