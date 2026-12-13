# 02 — Static ProfilePage JSON-LD on vite-seo-ts

> Plan: [README.md](README.md)

## Goal

Each prerendered page head carries one ProfilePage JSON-LD, built by the shared `seo()` plugin instead of the hand-rolled one.

## Steps

1. Add `@cjournois/vite-seo-ts` `0.1.0`. `vite.plugins.js` keeps `virtual:resume-locales` and the data copy, and replaces the sitemap, robots, locale heads and precompress code with `seo()` + `precompress()`.
2. `structured-data.ts`: one `generateProfilePageStructuredData` (ProfilePage → Person with `sameAs`); drop the WebPage duplicate and the placeholder fields.
3. `resume-head.ts` maps to the package `PageHead` (with `jsonLd`). JSON-LD is build-only, generated from the raw `resume.json` (its flat `skills` list feeds `knowsAbout`); the client no longer injects any, so a page has exactly one.

## Verification

- `just lint test`, then `VITE_SITE_URL=https://cjournois.com bun run build`: `dist/en/index.html` and `dist/fr/architect/index.html` each have exactly one `application/ld+json` whose `@type` is `ProfilePage` and whose `sameAs` lists GitHub and Forgejo. `sitemap.xml`, `robots.txt` and `.gz` twins are still written.
