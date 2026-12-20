// The workload a visitor describes, and the quantities price files can use.

export interface Workload {
  hosts: number;            // infrastructure hosts or nodes, including APM hosts
  apm_hosts: number;        // hosts running APM or tracing agents
  apm_memory_gib: number;   // memory per APM host, for vendors that bill by memory
  custom_series: number;    // active custom metric series
  scrape_interval_s: number;
  log_gb: number;           // logs ingested and indexed a month
  trace_gb: number;         // traces ingested a month
  users_full: number;
  users_basic: number;
}

export const PRESETS: Record<"small" | "medium" | "large", Workload> = {
  small: { hosts: 20, apm_hosts: 5, apm_memory_gib: 16, custom_series: 5_000, scrape_interval_s: 60, log_gb: 200, trace_gb: 100, users_full: 2, users_basic: 3 },
  medium: { hosts: 100, apm_hosts: 30, apm_memory_gib: 16, custom_series: 50_000, scrape_interval_s: 60, log_gb: 1_000, trace_gb: 500, users_full: 5, users_basic: 15 },
  large: { hosts: 400, apm_hosts: 120, apm_memory_gib: 32, custom_series: 200_000, scrape_interval_s: 30, log_gb: 4_000, trace_gb: 2_000, users_full: 20, users_basic: 60 },
};

/** Conversions, shown to the visitor next to every result. */
export const ASSUMPTIONS = {
  bytes_per_log_event: 1_000,       // 1 GB of logs is 1M events
  bytes_per_span: 1_000,            // 1 GB of traces is 1M spans
  spans_per_trace: 50,
  metric_points_per_gb_m: 10.8,     // about 93 bytes per stored data point
  seconds_per_month: 2_592_000,     // 30 days
  hours_per_month: 730,
};

export type Quantities = Workload & {
  infra_hosts: number;
  dpm: number;            // data points a minute
  datapoints_m: number;   // data points a month, millions
  metrics_gb: number;
  log_events_m: number;
  spans_m: number;
  traces_m: number;
  total_gb: number;       // logs + traces + metrics
  users: number;
};

export function quantities(w: Workload): Quantities {
  const datapoints_m = (w.custom_series * ASSUMPTIONS.seconds_per_month) / w.scrape_interval_s / 1e6;
  const metrics_gb = datapoints_m / ASSUMPTIONS.metric_points_per_gb_m;
  const spans_m = (w.trace_gb * 1e9) / ASSUMPTIONS.bytes_per_span / 1e6;
  return {
    ...w,
    infra_hosts: Math.max(w.hosts - w.apm_hosts, 0),
    dpm: (w.custom_series * 60) / w.scrape_interval_s,
    datapoints_m,
    metrics_gb,
    log_events_m: (w.log_gb * 1e9) / ASSUMPTIONS.bytes_per_log_event / 1e6,
    spans_m,
    traces_m: spans_m / ASSUMPTIONS.spans_per_trace,
    total_gb: w.log_gb + w.trace_gb + metrics_gb,
    users: w.users_full + w.users_basic,
  };
}

export function validateWorkload(w: Workload): string[] {
  const errs: string[] = [];
  for (const [k, v] of Object.entries(w)) {
    if (!Number.isFinite(v) || v < 0) errs.push(`${k} must be a number of zero or more`);
  }
  if (w.apm_hosts > w.hosts) errs.push("APM hosts can't be more than hosts");
  if (w.scrape_interval_s <= 0) errs.push("scrape interval must be more than zero");
  return errs;
}
