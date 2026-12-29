# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Calculation engine: workload conversions, a safe quantity evaluator, tiered prices, monthly minimums and lower bounds.
- Price files for 50 platforms that store metrics, logs and traces: 37 priced at list price, 13 listed with the reason they can't be priced yet. Prices checked 2026-12-19.
- Browser page: presets, line-by-line breakdown, share link, CSV download, and the conversions used.
- Tests that validate every price file and pin the medium preset to the research figures.
- Weekly check for price files older than 60 days.

### Changed

- CI runs locally through `scripts/ci.sh` and a pre-push hook, the same way as the other OpsMastery Labs repos. The GitHub Actions `ci.yml` is removed. The weekly stale-price workflow is unchanged.
