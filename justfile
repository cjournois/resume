default:
    @just --list

# Each service owns its justfile, so a per-unit pipeline running `just` in services/<svc> stays scoped to it.
_forall recipe *args:
    for d in services/*/; do if test -f "$d/justfile"; then just -f "$d/justfile" -d "$d" {{recipe}} {{args}} || exit 1; fi; done

install: (_forall "install")

ci: (_forall "ci")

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

# Install the Playwright harness (frozen to e2e/bun.lock) + browsers.
e2e-install:
    just -d e2e -f e2e/justfile ci

# Full stack on an ephemeral kind cluster, driven by e2e/stack.json; tears it down on exit.
e2e-full:
    ./e2e/node_modules/.bin/e2e-kind e2e/stack.json
