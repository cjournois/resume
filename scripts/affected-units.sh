#!/usr/bin/env bash
set -euo pipefail

declare -A globs=()
for dir in "$@"; do
	[ -f "$dir/justfile" ] && globs[${dir%/}]="${dir%/}/*"
done

for workflow in .github/workflows/ci-*.yml; do
	[ -f "$workflow" ] || continue
	unit=$(sed -nE 's/^[[:space:]]*working_directory:[[:space:]]*"?([^"]*)"?[[:space:]]*$/\1/p' "$workflow" | head -1)
	[ -n "$unit" ] && [ -n "${globs[$unit]+set}" ] || continue
	while IFS= read -r glob; do
		globs[$unit]+=$'\n'"$glob"
	done < <(awk '/^[[:space:]]*paths:/ { inside = 1; next } inside && /^[[:space:]]*- / { sub(/^[[:space:]]*- /, ""); gsub(/["\047]/, ""); print; next } { inside = 0 }' "$workflow")
done

every() {
	echo "affected: every unit ($1)" >&2
	[ ${#globs[@]} -eq 0 ] || printf '%s\n' "${!globs[@]}" | sort
	exit 0
}

[ "${FULL:-}" = 1 ] && every "FULL=1"
git rev-parse -q --verify HEAD >/dev/null || every "no commit yet"
mapfile -d '' -t changed < <(git diff -z --name-only --no-renames HEAD && git ls-files -z --others --exclude-standard)
[ ${#changed[@]} -gt 0 ] || every "clean tree"

declare -A picked=()
for file in "${changed[@]}"; do
	owned=""
	for unit in "${!globs[@]}"; do
		while IFS= read -r glob; do
			# shellcheck disable=SC2053 # the right side is a glob on purpose
			if [[ $file == $glob ]]; then
				picked[$unit]=1
				owned=1
				break
			fi
		done <<<"${globs[$unit]}"
	done
	[ -n "$owned" ] || [[ $file == *.md ]] || every "$file belongs to no unit"
done

echo "affected: ${#picked[@]} of ${#globs[@]} units" >&2
[ ${#picked[@]} -eq 0 ] || printf '%s\n' "${!picked[@]}" | sort
