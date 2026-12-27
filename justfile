default:
    @just --list

install:
    ws run install

ci:
    ws run ci

lint:
    ws run lint

lint-fix:
    ws run lint-fix

test:
    ws run test

test-coverage:
    ws run test-coverage

build:
    ws run build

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
