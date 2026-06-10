---
component: resume-helm
status: active
kind: package
depends_on: [resume]
---

# resume-helm

Helm chart that deploys the [resume](resume.md) container as a Deployment + ClusterIP Service on the dramble cluster. Published as an OCI artifact to `git.journois.com`.

> Part of: [architecture.md](../architecture.md#components)

## Key files

| Path | Purpose |
|---|---|
| `resume/Chart.yaml` | Chart metadata |
| `resume/values.yaml` | Defaults — image, port, resources, probe |
| `resume/templates/deployment.yaml` | Deployment (single replica nginx) |
| `resume/templates/service.yaml` | ClusterIP Service |
| `resume/templates/_helpers.tpl` | Naming helpers |
| `justfile` | Lint/test/build/package recipes |

## Values

| Key | Default | Notes |
|---|---|---|
| `image.repository` | `registry.journois.com/cjournois/resume` | Build target of the resume service |
| `image.tag` | `latest` | `# renovate: ignore` — driven by CI image-build |
| `image.pullPolicy` | `Always` | Required since tag is `latest` |
| `port` | `8080` | Container port; matches nginx config in resume |
| `resources.requests` | `cpu: 10m`, `memory: 16Mi` | Static site has no work to do |
| `resources.limits` | `cpu: 20m`, `memory: 32Mi` | Hard cap |
| `probe.path` | `/` | Used for liveness/readiness |

## Consumed by

The chart is referenced from `devops/dramble-manager` (see `k8s/base/.../resume/`), which provides:
- Environment-specific overrides (Ingress, TLS cert, hostnames)
- Per-locale routing if applicable

## Versioning

Chart and app versions are decoupled. Release tag prefix: `resume-helm-<semver>` (chart) and `resume-<semver>` (app), per the meta-repo's per-unit tag convention.

## Build

`just lint` (`helm lint`), `just test` (chart render + diff guards), `just build` (`helm package`). The chart push to the OCI registry happens in CI via the reusable pipeline.
