import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS module
import { loadVendors } from "../scripts/build-data.mjs";
import { compare, validateVendor, type Vendor } from "../src/model";
import { PRESETS } from "../src/workload";

const vendors = loadVendors() as Vendor[];

describe("price files", () => {
  it("are all valid", () => {
    expect(vendors.flatMap(validateVendor)).toEqual([]);
  });
  it("cover 50 platforms, 37 priced", () => {
    expect(vendors).toHaveLength(50);
    expect(vendors.filter((v) => v.status === "priced")).toHaveLength(37);
  });
});

// Monthly list price at the medium preset, from the Dec 2026 research.
// A change here means a price file or a conversion changed: update deliberately.
const MEDIUM: Record<string, number> = {
  splunk: 9500, sumo: 8625, aws: 7577, solarwinds: 7400, dynatrace: 7118, datadog: 6350, mackerel: 5090,
  honeycomb: 4500, azure: 3473, appdynamics: 3180, newrelic: 3120, groundcover: 3000, instana: 2661,
  sematext: 2255, metoro: 2000, grafana: 1910, logicmonitor: 1900, highlight: 1875, last9: 1549,
  logzio: 1370, kloudmate: 1098, cubeapm: 1000, openobserve: 850, observe: 802, coroot: 800, site24x7: 790,
  gcp: 705, parseable: 692, signoz: 666, middleware: 510, coralogix: 504, axiom: 255, betterstack: 250,
  uptrace: 199, oneuptime: 170, elastic: 169, dash0: 133,
};

describe("medium preset", () => {
  const { priced, median, unpriced } = compare(vendors, PRESETS.medium);
  it("matches the research figures", () => {
    const got = Object.fromEntries(priced.map((r) => [r.vendor.id, Math.round(r.monthly)]));
    for (const [id, want] of Object.entries(MEDIUM)) expect([id, Math.abs(got[id] - want) <= 1]).toEqual([id, true]);
  });
  it("ranks Splunk first and has the research median", () => {
    expect(priced[0].vendor.id).toBe("splunk");
    expect(Math.round(median)).toBe(1549);
    expect(unpriced).toHaveLength(13);
  });
  it("is deterministic", () => {
    expect(compare(vendors, PRESETS.medium).priced.map((r) => r.vendor.id)).toEqual(priced.map((r) => r.vendor.id));
  });
});

describe("other presets", () => {
  it("price every platform without errors and grow with the workload", () => {
    const s = compare(vendors, PRESETS.small), l = compare(vendors, PRESETS.large);
    expect(s.priced).toHaveLength(37);
    expect(l.median).toBeGreaterThan(s.median);
    for (const r of [...s.priced, ...l.priced]) expect(Number.isFinite(r.monthly) && r.monthly >= 0).toBe(true);
  });
  it("applies a monthly minimum", () => {
    const s = compare(vendors, PRESETS.small).priced.find((r) => r.vendor.id === "cubeapm")!;
    expect(s.monthly).toBe(1000);
    expect(s.minimumApplied).toBe(true);
  });
});
