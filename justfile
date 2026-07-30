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

# Run the Playwright smoke test against an already-running site (kind via `just e2e-full`).
test-e2e:
    just -d e2e -f e2e/justfile test

# Install the Playwright harness + browsers.
e2e-install:
    just -d e2e -f e2e/justfile install

# Full stack on an ephemeral kind cluster, driven by e2e/stack.json. Self-contained;
# dumps diagnostics and tears the cluster down on exit. Run by unit.yml's e2e job.
e2e-full:
    ./e2e/node_modules/.bin/e2e-kind e2e/stack.json
