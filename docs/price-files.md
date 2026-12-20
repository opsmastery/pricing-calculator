# Price files

Each file in `prices/` describes one vendor. The file name is the vendor `id`.

## A priced vendor

```yaml
id: datadog
name: "Datadog"
type: "Full-stack"            # Full-stack, Logs-first, Metrics-first, OTel-native, eBPF / Kubernetes, ITOM, Cloud provider
status: priced
confidence: verified          # verified: from the vendor's own page. third-party: resellers, marketplaces or reviews
checked: 2026-12-19           # the day someone read the source page
source: "https://www.datadoghq.com/pricing/list/"
lower_bound: true             # optional: part of the workload isn't priced, so the total is a minimum
minimum_monthly: 1000         # optional: the vendor's monthly minimum
notes:                        # optional: shown under the vendor's breakdown
  - "Annual billing."
lines:
  - label: "Custom metrics beyond 100 per host, per 100"
    meter: custom_metrics_100
    quantity: "max(custom_series - hosts * 100, 0) / 100"
    unit_price: 5
```

`quantity` is an arithmetic expression. It can use numbers, `+ - * /`, parentheses, `min()`, `max()` and these names:

| Name | Meaning |
| --- | --- |
| `hosts`, `apm_hosts`, `infra_hosts` | All hosts, hosts with APM, hosts without APM |
| `apm_memory_gib` | Memory per APM host |
| `custom_series`, `scrape_interval_s` | Active custom series and their interval |
| `dpm`, `datapoints_m`, `metrics_gb` | Data points a minute, data points a month (millions), metric storage in GB |
| `log_gb`, `log_events_m` | Logs a month in GB and in millions of events |
| `trace_gb`, `spans_m`, `traces_m` | Traces a month in GB, spans and traces in millions |
| `total_gb` | Logs plus traces plus metrics, in GB |
| `users_full`, `users_basic`, `users` | Users |

A line can use `tiers` instead of `unit_price` for volume pricing:

```yaml
    tiers:
      - { up_to: 10000, unit_price: 0.3 }
      - { up_to: 250000, unit_price: 0.1 }
      - { up_to: null, unit_price: 0.05 }
```

`meter` is a label from the shared meter list (`host_month`, `apm_host_month`, `log_gb_ingest`, `trace_gb_ingest`, `spans_1M`, `metric_datapoints_1M`, `metric_series_1k`, `custom_metrics_100`, `gb_ingest_any_signal`, `user_month`, `platform_fee_month`, `other` and others). It doesn't change the math.

## A vendor that can't be priced yet

```yaml
id: kloudfuse
name: "Kloudfuse"
type: "Full-stack"
status: not-priced
checked: 2026-12-19
source: "https://www.kloudfuse.com/pricing"
reason: "Not public. Sold as an annual price by daily volume tier."
```

## Updating a price

1. Read the vendor's pricing page and change the file.
2. Set `checked` to today and keep `source` pointing at the page you read.
3. Run `npm test`. If the medium-preset figure changes, update it in `test/prices.test.ts` in the same pull request and say why in the description.

List prices only: no negotiated discounts, no promotions, no prices shared privately.
