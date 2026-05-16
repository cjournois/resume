default:
    @just --list

_forall recipe *args:
    for d in services/*/; do if test -f "$d/package.json"; then (cd "$d" && bun run {{recipe}} {{args}}); fi; done

install:
    for d in services/*/; do if test -f "$d/package.json"; then (cd "$d" && bun install); fi; done

ci:
    for d in services/*/; do if test -f "$d/package.json"; then (cd "$d" && bun install --frozen-lockfile); fi; done

lint: (_forall "lint")

lint-fix: (_forall "lint-fix")

test: (_forall "test")

test-coverage: (_forall "test-coverage")

build: (_forall "build")

release: (_forall "release")
