default:
    @just --list

# Runs a recipe in each unit the uncommitted changes affect that defines it (every unit with FULL=1).
_forall recipe *args:
    units=$(scripts/affected-units.sh packages/*/ services/*/) || exit 1; for d in $units; do summary=$(just -f "$d/justfile" --summary) || { echo "$d/justfile does not parse" >&2; exit 1; }; if printf '%s\n' $summary | grep -qx -- '{{recipe}}'; then just -f "$d/justfile" -d "$d" {{recipe}} {{args}} || exit 1; fi; done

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

# Run the Playwright smoke test against an already-running site (kind via `just e2e-full`).
test-e2e:
    just -d e2e -f e2e/justfile test

# Install the Playwright harness (frozen to e2e/bun.lock) + browsers.
e2e-install:
    just -d e2e -f e2e/justfile ci

# Full stack on an ephemeral kind cluster, driven by e2e/stack.json; tears it down on exit.
e2e-full:
    ./e2e/node_modules/.bin/e2e-kind-ts e2e/stack.json
