import { evaluate, identifiers } from "./expr";
import { quantities, type Quantities, type Workload } from "./workload";

export interface Tier { up_to: number | null; unit_price: number }
export interface PriceLine {
  label: string;
  meter: string;
  quantity: string;
  unit_price?: number;
  tiers?: Tier[];
}
export interface PricedVendor {
  id: string; name: string; type: string; status: "priced";
  confidence: "verified" | "third-party"; checked: string; source: string;
  lower_bound?: boolean; minimum_monthly?: number; notes?: string[]; lines: PriceLine[];
}
export interface UnpricedVendor {
  id: string; name: string; type: string; status: "not-priced"; checked: string; source: string; reason: string;
}
export type Vendor = PricedVendor | UnpricedVendor;

export interface LineResult { label: string; meter: string; quantity: number; cost: number; detail: string }
export interface VendorResult {
  vendor: PricedVendor; monthly: number; lines: LineResult[]; minimumApplied: boolean;
}

const QUANTITY_NAMES = Object.keys(quantities({ hosts: 1, apm_hosts: 0, apm_memory_gib: 1, custom_series: 0, scrape_interval_s: 60, log_gb: 0, trace_gb: 0, users_full: 0, users_basic: 0 }));

function tiered(q: number, tiers: Tier[]): { cost: number; detail: string } {
  let cost = 0, prev = 0;
  const parts: string[] = [];
  for (const t of tiers) {
    const cap = t.up_to ?? Infinity;
    const n = Math.max(Math.min(q, cap) - prev, 0);
    if (n > 0) { cost += n * t.unit_price; parts.push(`${fmtNum(n)} × $${t.unit_price}`); }
    prev = cap;
    if (q <= cap) break;
  }
  return { cost, detail: parts.join(" + ") || "0" };
}

export function fmtNum(n: number): string {
  const r = Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 100) / 100;
  return r.toLocaleString("en-US");
}

export function priceVendor(v: PricedVendor, q: Quantities): VendorResult {
  const lines = v.lines.map((l) => {
    const quantity = Math.max(evaluate(l.quantity, q as unknown as Record<string, number>), 0);
    if (l.tiers) {
      const t = tiered(quantity, l.tiers);
      return { label: l.label, meter: l.meter, quantity, cost: t.cost, detail: t.detail };
    }
    const price = l.unit_price ?? 0;
    return { label: l.label, meter: l.meter, quantity, cost: quantity * price, detail: `${fmtNum(quantity)} × $${price}` };
  });
  const sum = lines.reduce((a, l) => a + l.cost, 0);
  const min = v.minimum_monthly ?? 0;
  return { vendor: v, lines, monthly: Math.max(sum, min), minimumApplied: sum < min };
}

export function compare(vendors: Vendor[], w: Workload): { priced: VendorResult[]; unpriced: UnpricedVendor[]; median: number } {
  const q = quantities(w);
  const priced = vendors
    .filter((v): v is PricedVendor => v.status === "priced")
    .map((v) => priceVendor(v, q))
    .sort((a, b) => b.monthly - a.monthly || a.vendor.name.localeCompare(b.vendor.name));
  const unpriced = vendors.filter((v): v is UnpricedVendor => v.status === "not-priced").sort((a, b) => a.name.localeCompare(b.name));
  const vals = priced.map((r) => r.monthly).sort((a, b) => a - b);
  const n = vals.length;
  const median = n === 0 ? 0 : n % 2 ? vals[(n - 1) / 2] : (vals[n / 2 - 1] + vals[n / 2]) / 2;
  return { priced, unpriced, median };
}

/** Problems with a price file, empty when it is valid. */
export function validateVendor(v: Vendor): string[] {
  const errs: string[] = [];
  const need = (k: string, ok: boolean) => { if (!ok) errs.push(`${v.id ?? "?"}: ${k}`); };
  need("id must be lower-kebab-case", typeof v.id === "string" && /^[a-z0-9-]+$/.test(v.id));
  need("name is required", typeof v.name === "string" && v.name.length > 0);
  need("checked must be YYYY-MM-DD", typeof v.checked === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.checked));
  need("source must be an https URL", typeof v.source === "string" && v.source.startsWith("https://"));
  if (v.status === "not-priced") { need("reason is required", typeof v.reason === "string" && v.reason.length > 0); return errs; }
  need("status must be priced or not-priced", v.status === "priced");
  need("confidence must be verified or third-party", v.confidence === "verified" || v.confidence === "third-party");
  need("lines must not be empty", Array.isArray(v.lines) && v.lines.length > 0);
  for (const l of v.lines ?? []) {
    need(`line "${l.label}" needs unit_price or tiers`, typeof l.unit_price === "number" || Array.isArray(l.tiers));
    try {
      for (const id of identifiers(l.quantity)) need(`line "${l.label}" uses unknown quantity ${id}`, QUANTITY_NAMES.includes(id));
    } catch (e) { errs.push(`${v.id}: line "${l.label}": ${(e as Error).message}`); }
  }
  return errs;
}
