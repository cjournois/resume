---
component: resume-helm
status: active
depends_on: [resume]
---

# resume-helm

Helm chart that deploys the [resume](resume.md) container as a Deployment, a PodDisruptionBudget and a ClusterIP Service on the dramble cluster. Published to the Forgejo Helm repository `https://git.journois.com/api/packages/cjournois/helm`.

> Part of: [architecture.md](../architecture.md#components)

## Key files

| Path | Purpose |
|---|---|
| `resume/Chart.yaml` | Chart metadata |
| `resume/values.yaml` | Defaults: image, replicas, port, resources, probe |
| `resume/templates/deployment.yaml` | Deployment: rolling update (surge 1, unavailable 0), startup/readiness/liveness probes, preStop sleep, spread across nodes |
| `resume/templates/pdb.yaml` | PodDisruptionBudget (`minAvailable: 1`), rendered only when `replicas > 1` |
| `resume/templates/service.yaml` | ClusterIP Service |
| `resume/templates/_helpers.tpl` | Naming and label helpers |
| `test/render.sh` | Render guards over `helm template` |
| `justfile` | Lint/test/build recipes |

## Values

| Key | Default | Notes |
|---|---|---|
| `image.repository` | `registry.journois.com/cjournois/resume` | Build target of the resume service |
| `image.tag` | `latest` | `# renovate: ignore`; dramble-manager pins a version + digest |
| `image.pullPolicy` | `Always` | Required since tag is `latest` |
| `replicas` | `2` | Above 1 also renders the PDB |
| `port` | `8080` | Container port; matches nginx config in resume |
| `preStopSleepSeconds` | `5` | Drain delay before nginx stops |
| `resources.requests` | `cpu: 10m`, `memory: 16Mi` | Static site has no work to do |
| `resources.limits` | `cpu: 20m`, `memory: 32Mi` | Hard cap |
| `probe.path` | `/` | Startup, readiness and liveness |

## Consumed by

`devops/dramble-manager` at `k8s/base/public/cjournois-resume/` pulls the chart through kustomize `helmCharts` and adds the image pin, the certificate, the blackbox probe and the Traefik IngressRoute.

## Versioning

Chart and app versions are decoupled. Release tag prefix: `resume-helm-<semver>` (chart) and `resume-<semver>` (app), per the meta-repo's per-unit tag convention.

## Build

`just lint` (`helm lint` + `shellcheck test/render.sh`), `just test` (`test/render.sh`), `just build` (`helm package`). CI (`ci-resume-helm.yml`) publishes the chart through the reusable pipeline and runs the kind e2e job described in [e2e/README.md](../../e2e/README.md).
