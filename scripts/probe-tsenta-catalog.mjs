/**
 * Read-only: Tsenta jobs catalog access and a sample US internship search.
 * Usage: node scripts/probe-tsenta-catalog.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Tsenta } from "@tsenta/sdk";

const envPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".env.local");
let key = process.env.TSENTA_PARTNER_KEY?.trim() ?? "";
if (!key && fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*TSENTA_PARTNER_KEY\s*=\s*(.*)$/);
    if (match) key = match[1].trim().replace(/^["']|["']$/g, "");
  }
}

if (!key) {
  console.error("TSENTA_PARTNER_KEY is not set in .env.local.");
  process.exit(1);
}

const client = new Tsenta({ apiKey: key, timeout: 60_000 });
const usage = await client.catalog.usage();
console.log("Catalog access:", JSON.stringify(usage, null, 2));

if (!usage.enabled) {
  console.error("Jobs catalog is not enabled on this partner account.");
  process.exit(1);
}

const page = await client.catalog.searchJobs({
  jobType: "INTERNSHIP",
  country: "US",
  canApply: true,
  postedWithinDays: 30,
  limit: 10,
});

console.log(`Sample page: ${page.jobs.length} jobs (hasMore=${page.pagination.hasMore})`);
for (const job of page.jobs.slice(0, 5)) {
  console.log(`- ${job.companyName}: ${job.title} (${job.listingId}) canApply=${job.canApply}`);
}