# resume-e2e

Playwright end-to-end smoke test for the resume portfolio. Loads the **deployed**
static site through headless Chromium and confirms it builds and serves.

## One-time setup

```bash
just e2e-install   # bun install --frozen-lockfile + a Chromium build for Playwright
```

## Run the suite

The harness targets a running site at `http://127.0.0.1:8080`:

```bash
just e2e-full   # builds the image, runs it on an ephemeral kind cluster, tears down
```

`just e2e-full` is a one-liner over [`@cjournois/e2e-kind-ts`](https://git.journois.com/cjournois/library),
which reads `stack.json`. Two entries there are not self-evident: `setRepository: true`, because the
chart defaults its image repository to the remote registry and would otherwise ignore the locally
loaded image, and an image with no `helmKey`, because this single-service chart keeps its image block
at the top level (`image.tag`, not `<key>.image.tag`).

## Scope

The site is static (no backend, db, or auth), so the test is deliberately minimal:
the document loads with a 2xx and the SPA shell renders. In CI it runs as the `e2e`
job of the helm unit — see `.github/workflows/ci-resume-helm.yml`.
