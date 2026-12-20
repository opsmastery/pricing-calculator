# Contributing

Thanks for helping keep the prices honest.

- **Price changes:** follow [docs/price-files.md](docs/price-files.md). Link the vendor page you read in the pull request. Public list prices only.
- **Code changes:** add or update tests, then run `npm test`, `npm run typecheck` and `npm run build` before you open a pull request.
- **New vendors:** the calculator covers platforms that store metrics, logs and traces in one product. Open an issue first if you're not sure a vendor fits.

## Vendor parity rule

The opsmastery tools share one list of supported observability vendors. When an adapter in any opsmastery tool gets a new vendor, every other opsmastery tool with vendor adapters is updated in the same pass: code, specs, docs, tests, vendor lists, and README or support matrices.

- Here the vendor list is the price files in `prices/`, one per vendor ([docs/price-files.md](docs/price-files.md)). When another opsmastery tool adds a hosted vendor, its price file is added or re-checked in the same pass.
- The calculator prices more vendors than the other tools read. A price file on its own does not ask the other tools to add that vendor.
- If a vendor does not fit the calculator (for example, it doesn't store metrics, logs and traces in one product), the pull request says so, with the reason. "Not yet" is not a reason.
- A PR that adds a vendor links the matching PRs in the other opsmastery repos.

Keep the page free of trackers and outside requests. Everything it needs ships with it.

Commits use Conventional Commits, for example `fix(prices): update Datadog log indexing price`.
