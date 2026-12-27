#!/usr/bin/env bash
# Local CI for this repo. Runs on this machine, not on a GitHub runner.
# Run it with `make ci` or scripts/ci.sh; the pre-push hook (if enabled) runs it too.
set -euo pipefail
cd "$(dirname "$0")/.."
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
step() { printf '\n== %s\n' "$*"; }
need() { command -v "$1" >/dev/null 2>&1 || { echo "missing tool: $1 ($2)" >&2; exit 1; }; }

step "shell scripts"
need shellcheck "brew install shellcheck"
for f in scripts/*.sh .githooks/*; do [ -f "$f" ] || continue; bash -n "$f"; shellcheck -S warning "$f"; done

if [ -f package.json ]; then
  need node "brew install node"; need npm "brew install node"
  step "node version"; node --version
  step "npm ci"; npm ci --no-audit --no-fund
  for s in typecheck lint test build; do
    if node -e 'process.exit((require("./package.json").scripts || {})[process.argv[1]] ? 0 : 1)' "$s"; then
      step "npm run $s"; npm run --silent "$s"
    fi
  done
fi

# ---- repo-specific steps start ----
step "build output is complete"
for f in dist/prices.json dist/calc.js site/prices.json site/calc.js; do [ -s "$f" ] || { echo "missing or empty: $f" >&2; exit 1; }; done
# ---- repo-specific steps end ----

step "gitleaks (full history)"
need gitleaks "brew install gitleaks"
gitleaks git . --redact --verbose --exit-code 1

printf "\nlocal CI passed\n"
