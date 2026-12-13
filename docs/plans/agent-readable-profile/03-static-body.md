# 03 — Static résumé body

> Plan: [README.md](README.md)

## Goal

The full résumé is in the HTML of every prerendered page, readable with JavaScript off.

## Steps

1. `resume-data.ts`: `loadResumeDataForLocale` takes an optional `fetch`, so the build can read `public/` from disk.
2. `ResumeDataProvider` and `App` accept optional initial data. The new `src/prerender.tsx` exports `render(path)`.
3. `mount.tsx`: when `#root` already has children, load the route's data and `hydrateRoot`; otherwise `createRoot` as before.
4. `seo({ ssrEntry })` points at `prerender.tsx`.

## Verification

- `just lint test`; a prerender test asserts that `render('/en')` contains the name and the forge sentence.
- After the build, `dist/en/index.html` contains the work history text inside `#root`; the e2e tier stays green with no hydration error in the console.
