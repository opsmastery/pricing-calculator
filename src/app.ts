// Browser UI. Everything runs on the page: nothing about the workload is sent anywhere.
// The workload is kept in the URL fragment (#...), which browsers never send to the server.
import { compare, fmtNum, type Vendor, type VendorResult } from "./model";
import { ASSUMPTIONS, PRESETS, validateWorkload, type Workload } from "./workload";

type Field = { key: keyof Workload; label: string; step: number; hint?: string };
const FIELDS: Field[] = [
  { key: "hosts", label: "Hosts or nodes", step: 1, hint: "Every monitored host, including APM hosts" },
  { key: "apm_hosts", label: "Hosts with APM or tracing", step: 1 },
  { key: "custom_series", label: "Custom metric series", step: 1000, hint: "Active series you send, beyond host basics" },
  { key: "log_gb", label: "Logs ingested a month (GB)", step: 10 },
  { key: "trace_gb", label: "Traces ingested a month (GB)", step: 10 },
  { key: "users_full", label: "Full users", step: 1 },
  { key: "users_basic", label: "Basic or read-only users", step: 1 },
  { key: "scrape_interval_s", label: "Metric interval (seconds)", step: 5 },
  { key: "apm_memory_gib", label: "Memory per APM host (GiB)", step: 1, hint: "Only used by vendors that bill by memory" },
];

const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v; else e.setAttribute(k, v);
  }
  for (const k of kids) e.append(k);
  return e;
}

function readHash(): Workload {
  const w = { ...PRESETS.medium };
  const p = new URLSearchParams(location.hash.slice(1));
  for (const f of FIELDS) {
    const v = p.get(f.key);
    if (v !== null && v !== "" && Number.isFinite(Number(v))) w[f.key] = Number(v);
  }
  return w;
}

function writeHash(w: Workload) {
  const p = new URLSearchParams();
  for (const f of FIELDS) p.set(f.key, String(w[f.key]));
  history.replaceState(null, "", "#" + p.toString());
}

function csv(rows: VendorResult[]): string {
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const out = ["rank,platform,monthly_usd,confidence,lower_bound,line,line_usd,checked,source"];
  rows.forEach((r, i) => {
    for (const l of r.lines) {
      out.push([i + 1, q(r.vendor.name), Math.round(r.monthly), r.vendor.confidence, r.vendor.lower_bound ? "yes" : "no", q(`${l.label}: ${l.detail}`), l.cost.toFixed(2), r.vendor.checked, r.vendor.source].join(","));
    }
  });
  return out.join("\n") + "\n";
}

export function mount(root: HTMLElement, vendors: Vendor[], pricesAsOf: string) {
  let w = readHash();
  let selected = "";

  const form = el("form", { class: "calc-form", "aria-label": "Your workload" });
  const presetRow = el("div", { class: "calc-presets", role: "group", "aria-label": "Presets" });
  const presetButtons = (Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((name) => {
    const b = el("button", { type: "button", "aria-pressed": "false" }, name[0].toUpperCase() + name.slice(1));
    b.addEventListener("click", () => { w = { ...PRESETS[name] }; sync(); });
    presetRow.append(b);
    return { name, b };
  });
  form.append(el("h2", {}, "Your workload"), presetRow);
  const inputs = new Map<keyof Workload, HTMLInputElement>();
  for (const f of FIELDS) {
    const id = `calc-${f.key}`;
    const input = el("input", { id, type: "number", min: "0", step: String(f.step), inputmode: "decimal" }) as HTMLInputElement;
    input.addEventListener("input", () => {
      const n = Number(input.value);
      if (input.value !== "" && Number.isFinite(n)) { w = { ...w, [f.key]: n }; render(); writeHash(w); markPreset(); }
    });
    inputs.set(f.key, input);
    const label = el("label", { for: id }, f.label);
    const wrap = el("div", { class: "calc-field" }, label, input);
    if (f.hint) wrap.append(el("small", {}, f.hint));
    form.append(wrap);
  }
  const paste = el("details", { class: "calc-paste" },
    el("summary", {}, "Paste a workload as JSON"),
    el("p", {}, "Use the field names from the share link, for example {\"hosts\": 100, \"log_gb\": 1000}. Nothing leaves your browser."));
  const ta = el("textarea", { rows: "4", "aria-label": "Workload JSON" }) as HTMLTextAreaElement;
  const pasteMsg = el("p", { class: "calc-msg", role: "status" });
  const apply = el("button", { type: "button", class: "btn" }, "Apply");
  apply.addEventListener("click", () => {
    try {
      const obj = JSON.parse(ta.value) as Record<string, unknown>;
      const next = { ...w };
      for (const f of FIELDS) if (typeof obj[f.key] === "number") next[f.key] = obj[f.key] as number;
      w = next; sync(); pasteMsg.textContent = "Applied.";
    } catch { pasteMsg.textContent = "That isn't valid JSON."; }
  });
  paste.append(ta, apply, pasteMsg);
  form.append(paste);

  const results = el("div", { class: "calc-results", role: "region", "aria-live": "polite", "aria-label": "Results" });
  root.replaceChildren(el("div", { class: "calc-grid" }, form, results));

  function markPreset() {
    for (const { name, b } of presetButtons) {
      const p = PRESETS[name];
      b.setAttribute("aria-pressed", String(FIELDS.every((f) => p[f.key] === w[f.key])));
    }
  }
  function sync() {
    for (const f of FIELDS) inputs.get(f.key)!.value = String(w[f.key]);
    markPreset(); writeHash(w); render();
  }

  function render() {
    const errs = validateWorkload(w);
    if (errs.length) { results.replaceChildren(el("p", { class: "calc-msg", role: "alert" }, errs.join(". ") + ".")); return; }
    const { priced, unpriced, median } = compare(vendors, w);
    if (!selected || !priced.some((r) => r.vendor.id === selected)) selected = priced[Math.floor(priced.length / 2)]?.vendor.id ?? "";
    const max = priced[0]?.monthly || 1;
    const lo = priced[priced.length - 1], hi = priced[0];

    const stat = (k: string, v: string, s: string) => el("div", { class: "calc-stat" }, el("span", {}, k), el("strong", {}, v), el("span", {}, s));
    const stats = el("div", { class: "calc-stats" },
      stat("Lowest", money(lo.monthly), lo.vendor.name),
      stat(`Median of ${priced.length} priced`, money(median), "a month"),
      stat("Highest", money(hi.monthly), hi.vendor.name));

    const list = el("ol", { class: "calc-bars" });
    for (const r of priced) {
      const b = el("button", { type: "button", "aria-pressed": String(r.vendor.id === selected) });
      const bar = el("span", { class: "calc-bar" }, el("span", { style: `width:${Math.max((r.monthly / max) * 100, 1).toFixed(1)}%` }));
      b.append(
        el("span", { class: "calc-name" }, r.vendor.name),
        bar,
        el("span", { class: "calc-usd" }, (r.vendor.lower_bound ? "from " : "") + money(r.monthly)),
        el("span", { class: `calc-conf ${r.vendor.confidence}` }, r.vendor.confidence === "verified" ? "Verified" : "Third-party"));
      b.addEventListener("click", () => { selected = r.vendor.id; render(); });
      list.append(el("li", {}, b));
    }

    const sel = priced.find((r) => r.vendor.id === selected)!;
    const tbody = el("tbody");
    for (const l of sel.lines) tbody.append(el("tr", {}, el("td", {}, `${l.label}: ${l.detail}`), el("td", { class: "num" }, money(l.cost))));
    if (sel.minimumApplied) tbody.append(el("tr", {}, el("td", {}, `Monthly minimum of ${money(sel.vendor.minimum_monthly!)} applies`), el("td", { class: "num" }, "")));
    const detail = el("div", { class: "calc-detail" },
      el("h3", {}, `How we got ${money(sel.monthly)} for ${sel.vendor.name}`),
      el("table", {},
        el("thead", {}, el("tr", {}, el("th", { scope: "col" }, "Line and conversion"), el("th", { scope: "col", class: "num" }, "$ a month"))),
        tbody,
        el("tfoot", {}, el("tr", {}, el("th", { scope: "row" }, sel.vendor.lower_bound ? "Total (a lower bound)" : "Total"), el("td", { class: "num" }, money(sel.monthly))))));
    for (const n of sel.vendor.notes ?? []) detail.append(el("p", { class: "calc-note" }, n));
    const src = el("a", { href: sel.vendor.source, rel: "noopener" }, "vendor pricing page");
    detail.append(el("p", { class: "calc-note" }, `Checked ${sel.vendor.checked} on the `, src, "."));

    const actions = el("div", { class: "calc-actions" });
    const share = el("button", { type: "button", class: "btn primary" }, "Copy share link");
    share.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(location.href); share.textContent = "Link copied"; } catch { share.textContent = "Copy the address bar"; }
    });
    const dl = el("button", { type: "button", class: "btn" }, "Download CSV");
    dl.addEventListener("click", () => {
      const a = el("a", { href: URL.createObjectURL(new Blob([csv(priced)], { type: "text/csv" })), download: "observability-prices.csv" });
      a.click(); URL.revokeObjectURL(a.href);
    });
    actions.append(share, dl);
    detail.append(actions);

    const un = el("details", { class: "calc-unpriced" }, el("summary", {}, `${unpriced.length} more platforms we can't price yet`));
    const ul = el("ul");
    for (const u of unpriced) ul.append(el("li", {}, el("a", { href: u.source, rel: "noopener" }, u.name), `: ${u.reason}`));
    un.append(ul);

    const a = ASSUMPTIONS;
    const assume = el("details", { class: "calc-assume" }, el("summary", {}, "Conversions we used"),
      el("ul", {},
        el("li", {}, `1 GB of logs is ${fmtNum(1e9 / a.bytes_per_log_event / 1e6)}M events; 1 GB of traces is ${fmtNum(1e9 / a.bytes_per_span / 1e6)}M spans, ${a.spans_per_trace} spans a trace.`),
        el("li", {}, `Metrics: series × (30 days ÷ interval). About ${Math.round(1000 / a.metric_points_per_gb_m)} bytes per data point when a vendor bills by GB.`),
        el("li", {}, `A month is ${a.hours_per_month} hours. Annual-billing list prices where a vendor offers them. Prices as of ${pricesAsOf}.`)));

    results.replaceChildren(
      stats,
      el("div", { class: "calc-panel" }, el("h2", {}, "Monthly list price"), list,
        el("p", { class: "calc-note" }, "\"from\" marks a lower bound: part of the workload isn't priced. Third-party prices come from resellers or reviews, not the vendor's page.")),
      detail, un, assume,
      el("p", { class: "calc-note" }, "List prices only. Negotiated contracts often cost less."));
  }

  sync();
}

async function boot() {
  const root = document.getElementById("calc");
  if (!root) return;
  const url = root.dataset.prices ?? "prices.json";
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { as_of: string; vendors: Vendor[] };
    mount(root, data.vendors, data.as_of);
  } catch (e) {
    root.textContent = "The price data didn't load. Refresh to try again.";
  }
}
boot();
