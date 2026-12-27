# Contributing

Thanks for helping keep the prices honest.

- **Price changes:** follow [docs/price-files.md](docs/price-files.md). Link the vendor page you read in the pull request. Public list prices only.
- **Set up your clone once:** `make hooks`. It turns on the git hooks.
- **Code changes:** add or update tests, then run `make ci` (or `scripts/ci.sh`) before you open a pull request. It runs the type check, the tests, the build and a secret scan on your machine, and the pre-push hook runs it again. Paste the last lines of its output in the pull request.
- **New vendors:** the calculator covers platforms that store metrics, logs and traces in one product. Open an issue first if you're not sure a vendor fits.

Keep the page free of trackers and outside requests. Everything it needs ships with it.

Commits use Conventional Commits, for example `fix(prices): update Datadog log indexing price`.
