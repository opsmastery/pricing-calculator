#!/usr/bin/env bash
# One-time setup for a clone: turn on the hooks, signed commits and the commit identity.
# Run it once after `git clone` (or `make hooks`). It changes this clone's git config only.
set -euo pipefail
cd "$(dirname "$0")/.."
KEY="${SIGNING_KEY:-$HOME/.ssh/id_ed25519.pub}"
[ -e "$KEY" ] || { echo "signing key not found: $KEY (set SIGNING_KEY)" >&2; exit 1; }
git config core.hooksPath .githooks
git config commit.gpgsign true
git config tag.gpgsign true
git config gpg.format ssh
git config user.signingkey "$KEY"
git config user.name "Jason Vance"
git config user.email "10712342+jasonvance@users.noreply.github.com"
chmod +x .githooks/* scripts/*.sh
echo "hooks: $(git config core.hooksPath)  signing: ssh ($KEY)  identity: $(git config user.email)"
