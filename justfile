default:
    @just --list

_forall recipe *args:
    for d in services/*/; do if test -f "$d/package.json"; then (cd "$d" && bun run {{recipe}} {{args}}) || exit 1; fi; done

install:
    for d in services/*/; do if test -f "$d/package.json"; then (cd "$d" && bun install) || exit 1; fi; done

ci:
    for d in services/*/; do if test -f "$d/package.json"; then (cd "$d" && rm -rf node_modules && bun install --frozen-lockfile) || exit 1; fi; done

lint: (_forall "lint")

lint-fix: (_forall "lint-fix")

test: (_forall "test")

test-coverage: (_forall "test-coverage")

build: (_forall "build")

# Build the production image and serve it on http://localhost:8080.
up:
    docker compose up -d --build

down:
    docker compose down

# Print resume data as paste-ready LinkedIn blocks (e.g. --locale fr --section about).
linkedin-export *args:
    cd services/linkedin-export && bun run format {{args}}

# Run the Playwright smoke test against an already-running site (kind via `just e2e`).
test-e2e:
    just -d e2e -f e2e/justfile test

# Install the Playwright harness + browsers.
e2e-install:
    just -d e2e -f e2e/justfile install

# Full e2e gate: build the static site image, run it on an ephemeral kind cluster,
# and drive it with Playwright. Self-contained; tears the cluster down on exit.
# This is what the reusable release.yml runs before pushing any tag.
e2e:
    #!/usr/bin/env bash
    set -euo pipefail
    cluster=resume-e2e
    kctx="kind-${cluster}"
    ns=resume
    tag="e2e-$(date +%s)"
    cleanup() {
        rc=$?
        if [ "$rc" -ne 0 ]; then
            echo "── e2e failed (rc=$rc); cluster diagnostics ──"
            kubectl --context "$kctx" -n "$ns" describe pods || true
            kubectl --context "$kctx" -n "$ns" logs deploy/resume --all-containers --tail=120 || true
        fi
        kill $(jobs -p) 2>/dev/null || true
        kind delete cluster --name "$cluster" >/dev/null 2>&1 || true
    }
    trap cleanup EXIT
    export DOCKER_BUILDKIT=1
    echo "▸ Creating kind cluster ${cluster}"
    kind delete cluster --name "$cluster" >/dev/null 2>&1 || true
    kind create cluster --name "$cluster" --wait 120s
    echo "▸ Building + loading image (tag ${tag})"
    docker build -f services/resume/Containerfile -t resume:${tag} services/resume
    kind load docker-image --name "$cluster" resume:${tag}
    echo "▸ helm upgrade --install"
    kubectl --context "$kctx" create ns "$ns" --dry-run=client -o yaml | kubectl --context "$kctx" apply -f -
    helm --kube-context "$kctx" upgrade --install resume packages/resume-helm/resume -n "$ns" \
      --set image.repository=resume --set image.tag=${tag} --set image.pullPolicy=IfNotPresent
    echo "▸ Waiting for Ready"
    kubectl --context "$kctx" -n "$ns" rollout status deploy/resume --timeout=120s
    echo "▸ Port-forwarding 8080 -> svc/resume-tcp:80"
    kubectl --context "$kctx" -n "$ns" port-forward svc/resume-tcp 8080:80 &
    echo "▸ Waiting for forwarded site"
    for _ in $(seq 1 30); do curl -sf http://127.0.0.1:8080/-/healthcheck >/dev/null 2>&1 && break; sleep 2; done
    echo "▸ Running Playwright"
    just test-e2e
