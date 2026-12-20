# Security policy

## Reporting a vulnerability

Please don't open a public issue. Report it privately through GitHub (the repository's **Security** tab, then **Report a vulnerability**) or email security@opsmastery.dev. You'll get an acknowledgement within three working days.

## What the calculator touches

- **Nothing leaves the browser.** The page loads its own script, stylesheet and `prices.json`, and makes no other requests. The workload is kept in the URL fragment, which browsers don't send to servers.
- **Price files are data, not code.** Quantities are parsed by a small arithmetic evaluator (`src/expr.ts`) that only allows numbers, known names, `+ - * /`, parentheses, `min` and `max`.
- **No storage.** No cookies, local storage or analytics.

## Supported versions

Only the latest version gets fixes until v1.0.0.
