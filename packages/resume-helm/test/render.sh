#!/usr/bin/env bash
# Renders the chart with default and overridden values and asserts on the manifests.
set -euo pipefail

chart="$(cd "$(dirname "$0")/../resume" && pwd)"
failures=0

render() {
	helm template resume "$chart" --namespace web "$@"
}

# expect <label> <manifest> <line that must appear verbatim>
expect() {
	if grep -qxF -- "$3" <<<"$2"; then
		echo "ok   $1"
	else
		echo "FAIL $1: no line '$3'" >&2
		failures=$((failures + 1))
	fi
}

defaults="$(render)"
kinds="$(grep -E '^kind: ' <<<"$defaults" | sort | paste -sd, -)"
if [[ "$kinds" == "kind: Deployment,kind: Service" ]]; then
	echo "ok   renders exactly one Deployment and one Service"
else
	echo "FAIL kinds: got '$kinds'" >&2
	failures=$((failures + 1))
fi
expect "default image" "$defaults" '          image: "registry.journois.com/cjournois/resume:latest"'
expect "default pull policy" "$defaults" '          imagePullPolicy: Always'
expect "default container port" "$defaults" '              containerPort: 8080'
expect "default probe path" "$defaults" '              path: /'
expect "default memory limit" "$defaults" '              memory: 32Mi'
expect "release namespace" "$defaults" '  namespace: web'
expect "service name" "$defaults" '  name: resume-tcp'
expect "service targets the named port" "$defaults" '      targetPort: tcp-http'

overridden="$(render \
	--set image.repository=example.org/resume \
	--set image.tag=1.2.3 \
	--set image.pullPolicy=IfNotPresent \
	--set port=9090 \
	--set probe.path=/healthz \
	--set resources.limits.memory=64Mi)"
expect "image override" "$overridden" '          image: "example.org/resume:1.2.3"'
expect "pull policy override" "$overridden" '          imagePullPolicy: IfNotPresent'
expect "port override" "$overridden" '              containerPort: 9090'
expect "probe path override" "$overridden" '              path: /healthz'
expect "resources override" "$overridden" '              memory: 64Mi'
if [[ "$(grep -cxF '              path: /healthz' <<<"$overridden")" -ne 3 ]]; then
	echo "FAIL probe path override: readiness, liveness and startup probes must all use it" >&2
	failures=$((failures + 1))
fi

if ((failures > 0)); then
	echo "$failures assertion(s) failed" >&2
	exit 1
fi
