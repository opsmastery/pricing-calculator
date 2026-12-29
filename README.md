# Observability pricing calculator

Describe the telemetry you send today and see what it would cost at public list prices on 37 observability platforms, with every conversion shown. Thirteen more platforms that handle metrics, logs and traces are listed with the reason they can't be priced yet.

It runs entirely in the browser. Nothing you type is sent anywhere: the workload lives in the page address after the `#`, which browsers never send to a server.

Live at https://opsmastery.dev/calc/ (once the site update is merged).

## How it works

1. You describe a workload: hosts, APM hosts, custom metric series, logs and traces a month, and users. Presets fill in small, medium and large examples.
2. The page converts it into the quantities vendors bill on (data points, events, spans, GB, host-hours). The conversions are listed on the page and in [`src/workload.ts`](src/workload.ts).
3. Each vendor's price file in [`prices/`](prices/) lists its price lines. Each line names the quantity it bills and the list price.
4. Results are ranked by monthly list price. Select a platform to see each line, the math, the date it was checked and a link to the vendor's pricing page.

List prices only. Negotiated contracts often cost less, and the page says so.

## Develop

Needs Node 20 or later.

```bash
npm install
npm test          # validates every price file and checks the medium preset against the research figures
npm run typecheck
npm run build     # writes dist/prices.json and dist/calc.js, and copies them to site/
npm run serve     # builds, then serves site/ on http://localhost:8080
npm run stale     # lists price files checked more than 60 days ago
```

Checks run on your own machine, not on a GitHub runner. `make ci` (or `scripts/ci.sh`) runs the shell lint, `npm ci`, the type check, the tests, the build and a gitleaks scan. Run `make hooks` once per clone to turn on the pre-push hook that runs it before every push. It needs `shellcheck` and `gitleaks` (`brew install shellcheck gitleaks`).

The page is plain HTML. To put it on a site, copy `site/calc.css`, `dist/calc.js` and `dist/prices.json` next to a page that has `<div id="calc" data-prices="prices.json"></div>` and loads `calc.js`.

## Price files

One YAML file per vendor. See [docs/price-files.md](docs/price-files.md) for the format and how to add or update a vendor. Every price file has a `source` link and a `checked` date, and a weekly job opens an issue when any file is more than 60 days old.

## License

Apache-2.0. See [LICENSE](LICENSE).
