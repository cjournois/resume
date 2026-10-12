# Resume

Multi-locale résumé site. React + Vite + Tailwind app served by nginx, deployed via Helm to the dramble cluster.

> Architecture and component details: [docs/architecture.md](docs/architecture.md)

## Stack

| Layer | Tech |
|---|---|
| App | React 19, Vite, Tailwind, TypeScript, Bun |
| Static data | `services/resume/public/data/{locale}/resume.json` (auto-discovered via `virtual:resume-locales`) |
| Serving | nginx (production image from `Containerfile`) |
| Deploy | Helm chart in `packages/resume-helm/`, published to `git.journois.com` |
| Image | `registry.journois.com/cjournois/resume:latest` (renovate: ignore) |

## Layout

```
services/
  resume/                  # React + Vite app, Containerfile, nginx (port 8080)
packages/
  resume-helm/             # Helm chart (Deployment + Service)
docs/
  architecture.md          # Component map
  components/              # One doc per buildable unit
  users/                   # Career-positioning content (job offers, letters) — agents skip
```

## Commands

All commands use `just` from project root. Each unit has its own justfile; the root one runs a recipe in every `services/*/justfile` and `packages/*/justfile` that defines it.

| Recipe | What |
|---|---|
| `install` | `bun install` in every service |
| `ci` | `bun install --frozen-lockfile` in every service |
| `lint`, `lint-fix` | ESLint via per-service `bun run lint` |
| `test`, `test-coverage` | `bun test` per service |
| `build` | Typecheck + Vite build, per service |
| `up`, `down` | `docker compose` the production nginx image on port 8080 |

Dev server: `cd services/resume && bun start`. There is no root `start` / `dev` recipe.

## Build-time configuration

`VITE_SITE_URL` (set in `.env`, CI, or `docker compose`) is required for the Vite plugins to emit `sitemap.xml` and `robots.txt` into `dist/`. Without it, those files are empty.

Locales are read at build time from `services/resume/public/data/*/resume.json` — adding a folder under `public/data/<code>/` is the only step needed to expose a new locale.

## Conventions

- **Bun** runtime — `bun test`, `bun run` (never npm/npx)
- **just** for all commands
- Tabs for indentation (except `.py`, `.json`, `.sh`, `.yml`, `.md`)
- Proprietary license (SPDX `UNLICENSED`)
- Helm chart is published as an OCI artifact to `registry.journois.com` per the meta-repo's per-unit semver tag convention (`resume-<version>`, `resume-helm-<version>`)

## Job offers live in the workspace

Offers, application letters and the employer registry are in the workspace at `docs/offers/`, with the `analyze-job-offer` and `create-job-offer-letter` skills that write them. This repo holds the resume only; those skills read `services/resume/public/data/` from here.
