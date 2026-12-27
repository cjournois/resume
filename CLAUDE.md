# Resume

Multi-locale résumé site. React + Vite + Tailwind app served by nginx, deployed via Helm to the dramble cluster.

> Architecture and component details: [docs/architecture.md](docs/architecture.md)

## Stack

| Layer | Tech |
|---|---|
| App | React 19, Vite, Tailwind, TypeScript, Bun |
| Static data | `services/resume/public/data/{locale}/resume.json` (auto-discovered via `virtual:resume-locales`) |
| Serving | nginx (production image from `Containerfile`) |
| Deploy | Helm chart in `packages/resume-helm/`, published to the Forgejo Helm repository on `git.journois.com` |
| Image | `registry.journois.com/cjournois/resume:latest` (renovate: ignore) |

## Layout

```
services/
  resume/                  # React + Vite app, Containerfile, nginx (port 8080)
packages/
  resume-helm/             # Helm chart (Deployment + PDB + Service)
e2e/                       # kind full-stack e2e harness (stack.json, Playwright)
docs/
  architecture.md          # Component map
  backlog.md               # Open work
  components/              # One doc per buildable unit
```

## Commands

All commands use `just` from project root. Each unit has its own justfile; the root one runs a recipe through cc-setup's `ws run`: only the `services/*` and `packages/*` units the uncommitted changes affect (a clean tree or `FULL=1` runs every unit), in parallel.

| Recipe | What |
|---|---|
| `install` | `bun install` in every service |
| `ci` | `bun install --frozen-lockfile` in every service |
| `lint`, `lint-fix` | Biome + ESLint (resume), `helm lint` + shellcheck (resume-helm) |
| `test` | `bun test` + the `e2e-ui` Playwright tier (resume), `test/render.sh` (resume-helm) |
| `test-coverage` | `bun test --coverage` (resume) |
| `mutation` (services/resume only) | Stryker on the per-test bun runner; scope with `--mutate <file>`. Runs `bun test --isolate`: the suites share DOM state and fail in one process |
| `build` | Typecheck + Vite build (resume), `helm package` (resume-helm) |
| `e2e-install`, `e2e-full` | Install the kind harness; run the full stack on an ephemeral kind cluster |
| `test-e2e` | Playwright smoke against a site already on port 8080 |
| `up`, `down` | `docker compose` the production nginx image on port 8080 |

Dev server: `cd services/resume && bun start`. There is no root `start` / `dev` recipe.

## Build-time configuration

`VITE_SITE_URL` is required for the Vite plugins to emit `sitemap.xml`, `robots.txt` and the per-locale `dist/<locale>/index.html` heads; without it they are skipped. The `Containerfile` defaults it to `https://cjournois.com`, since CI passes no build args; local builds read it from `.env`. The static heads and the client-side SEO both come from `src/util/seo/resume-head.ts`; `@cjournois/vite-seo-ts` writes the pages from `resumeRoutes` in `vite.plugins.js`, with the ProfilePage JSON-LD only in that static HTML. Each page's body is server-rendered by `src/prerender.tsx` and hydrated by `src/mount.tsx`, so render code must not read `window` or `localStorage` outside effects.

Locales are read at build time from `services/resume/public/data/*/resume.json` — adding a folder under `public/data/<code>/` is the only step needed to expose a new locale.

Per-role views (`/<locale>/<view>`) live in `public/data/<code>/views/<view>.json` and only reword `about`/`summary` and reorder or hide entries; they never add facts, and career and LinkedIn read only the master `resume.json`. See [docs/components/resume.md](docs/components/resume.md#views).

## Conventions

- **Bun** runtime — `bun test`, `bun run` (never npm/npx)
- **just** for all commands
- Tabs for indentation (except `.py`, `.json`, `.sh`, `.yml`, `.md`)
- Proprietary license (SPDX `UNLICENSED`)
- Per-unit semver tags (`resume-<version>`, `resume-helm-<version>`), released by `.github/workflows/release.yml`

## Public face of `cjournois/career`

This repo is the public face: the resume at cjournois.com. `cjournois/career` is the private face, with job applications, letters, the employer registry and public tenders, plus the skills that write them. Career reads `services/resume/public/data/{fr,en}/resume.json` from here as its single source of truth; nothing from career (employers, salaries, letters, tenders) is ever written back into this repo.