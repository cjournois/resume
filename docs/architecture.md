# Architecture

Two buildable units: the React app and the Helm chart that deploys it.

## Components

| Component | Kind | Doc |
|---|---|---|
| resume | service (web app) | [components/resume.md](components/resume.md) |
| resume-helm | package (Helm chart) | [components/resume-helm.md](components/resume-helm.md) |

## Data flow

```
public/data/<locale>/resume.json   ──┐
                                     │  (build-time via virtual:resume-locales)
services/resume (Vite build)     ────┤──>  dist/   ──>  nginx (Containerfile)  ──>  Pod
                                     │
VITE_SITE_URL  ──────────────────────┘  (drives sitemap.xml, robots.txt, <locale>/index.html)
```

The app is fully static. No backend, no database, no runtime API. The Helm chart wraps the nginx image as a single Deployment + ClusterIP Service.

## Design principles

- **Static-first.** Everything resolves at build time. No runtime config beyond `VITE_SITE_URL`.
- **Locale-by-folder.** Adding `public/data/<code>/resume.json` is the entire contract for adding a locale.
- **Tiny footprint.** Pod requests/limits are intentionally cpu=10m/20m, mem=16Mi/32Mi — there is no work to scale.
- **Per-unit semver.** App and chart are versioned independently; each ships under its own tag prefix.

## External integrations

- `registry.journois.com` — container image registry
- `git.journois.com` — Helm chart OCI publication (per meta-repo convention)
- Dramble cluster — deploy target (consumed by `dramble-manager`)
