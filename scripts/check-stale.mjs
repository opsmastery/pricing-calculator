// Lists price files checked more than MAX_AGE_DAYS ago. Exits 1 when any are stale.
// The weekly workflow runs this and opens an issue with the list.
import { loadVendors } from "./build-data.mjs";

const maxAge = Number(process.env.MAX_AGE_DAYS ?? 60);
const today = process.env.TODAY ? new Date(process.env.TODAY) : new Date();
const stale = loadVendors().filter((v) => (today - new Date(v.checked)) / 86_400_000 > maxAge);
if (stale.length === 0) { console.log(`All price files checked within ${maxAge} days.`); process.exit(0); }
console.log(`Price files older than ${maxAge} days:\n`);
for (const v of stale) console.log(`- ${v.id} (${v.name}): checked ${v.checked}, ${v.source}`);
process.exit(1);
