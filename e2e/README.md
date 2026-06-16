# resume-e2e

Playwright end-to-end smoke test for the resume portfolio. Loads the **deployed**
static site through headless Chromium and confirms it builds and serves.

## One-time setup

```bash
just e2e-install   # bun install + a Chromium build for Playwright
```

## Run the suite

The harness targets a running site at `http://127.0.0.1:8080`:

```bash
just e2e   # builds the image, runs it on an ephemeral kind cluster, tears down
```

## Scope

The site is static (no backend, db, or auth), so the test is deliberately minimal:
the document loads with a 2xx and the SPA shell renders. This is the pre-release
gate the reusable `release.yml` runs before tagging.
