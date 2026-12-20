// Reads prices/*.yaml and writes dist/prices.json for the page.
// `npm test` validates every file with the same code the page uses.
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import yaml from "js-yaml";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export function loadVendors(dir = "prices") {
  return readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort().map((f) => {
    const v = yaml.load(readFileSync(join(dir, f), "utf8"), { schema: yaml.JSON_SCHEMA });
    if (v.id !== f.replace(/\.yaml$/, "")) throw new Error(`${f}: id must match the file name`);
    return v;
  });
}

if (resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1] ?? "")) {
  const vendors = loadVendors();
  const asOf = vendors.map((v) => v.checked).sort()[0];
  mkdirSync("dist", { recursive: true });
  writeFileSync("dist/prices.json", JSON.stringify({ as_of: asOf, vendors }) + "\n");
  console.log(`wrote dist/prices.json: ${vendors.length} vendors, oldest check ${asOf}`);
}
