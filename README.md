# cjournois/resume

This project is licensed under the GNU AGPL-3.0.
See the [LICENSE](./LICENSE) file for details.

Multi-locale résumé site built with React, Vite, and Tailwind; static data under `public/data/{locale}/`, production image served by nginx.

## Project structure

```
services/
  resume/   # React + Vite app, Containerfile, nginx config
```

## Summary

- [Developer: Usage](#developer-usage)
- [Developer: Getting Started](#developer-getting-started)
- [Maintainer: Troubleshooting](#maintainer-troubleshooting)

---

## Developer: Usage

> Run the dev server locally, or build static assets for deployment. Locales are discovered at build time from `public/data/*/resume.json` (exposed to the app via `virtual:resume-locales`).

- **Development:** `npm start` — Vite dev server (hot reload).
- **Production build:** `just build` — TypeScript project references, then Vite build into `dist/`. With `VITE_SITE_URL` set, the Vite plugins also emit `sitemap.xml` and `robots.txt` in `dist/`, and copy `public/data`, `public/assets`, and optional `public/robots.txt` into `dist/`.
- **Docker:** `docker compose up` — builds the image from `Containerfile` and serves on [http://localhost:8080](http://localhost:8080). Compose sets `VITE_SITE_URL` for the build stage so sitemap URLs match the published origin.

---

## Developer: Getting Started

### Requirements

- Node.js `>=24`
- npm
- [just](https://github.com/casey/just)

### Development

- `just install` — Install dependencies
- `just lint` — ESLint
- `just lint-fix` — ESLint with automatic fixes
- `just test` — Vitest
- `just test-coverage` — Tests with coverage
- `npm start` — Vite dev server
- `just build` — Typecheck and production build
- `npm run build-clean` — Remove `dist/`

Optional: create a `.env` or `.env.production` with `VITE_SITE_URL=https://your.domain` so local production builds generate SEO files.

---

## Maintainer: Troubleshooting

> Notes for maintainers, issues, or to-do items

- **Empty sitemap in `dist/`:** `VITE_SITE_URL` must be non-empty at build time; ensure it is set in CI, Docker `ARG`/`ENV`, or env files that Vite loads for the active mode.
- **Locales missing in the app:** Each locale needs `public/data/<code>/resume.json`; the virtual module lists only those folders.
