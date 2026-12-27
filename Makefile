.PHONY: ci hooks

# Run the local CI. The pre-push hook runs the same script.
ci:
	./scripts/ci.sh

# One-time setup for a clone: hooks, signed commits, commit identity.
hooks:
	./scripts/setup-repo.sh
