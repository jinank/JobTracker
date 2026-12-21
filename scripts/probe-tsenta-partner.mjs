/**
 * Read-only Tsenta partner check: balance, catalog access, local env flags.
 * Usage: node scripts/probe-tsenta-partner.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { Tsenta } from "@tsenta/sdk";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");

function envHas(name) {
  if (process.env[name]?.trim()) return true;
  if (!fs.existsSync(envPath)) return false;
  return new RegExp(`^\\s*${name}\\s*=\\s*\\S`, "m").test(fs.readFileSync(envPath, "utf8"));
}

let key = process.env.TSENTA_PARTNER_KEY?.trim() ?? "";
if (!key && fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*TSENTA_PARTNER_KEY\s*=\s*(.*)$/);
    if (match) key = match[1].trim().replace(/^["']|["']$/g, "");
  }
}

console.log("Env flags:", {
  TSENTA_PARTNER_KEY: Boolean(key),
  TSENTA_WEBHOOK_SECRET: envHas("TSENTA_WEBHOOK_SECRET"),
});

if (!key) {
  console.error("\nSet TSENTA_PARTNER_KEY in .env.local or Vercel (Sandbox = sk_test_…).");
  process.exit(1);
}

const mode = key.startsWith("sk_test_") ? "sandbox" : "live";
console.log(`\nKey mode: ${mode}`);

const client = new Tsenta({ apiKey: key, timeout: 60_000 });

try {
  const usage = await client.usage.get();
  console.log("Partner balance (cents):", usage.balanceCents, "reserved:", usage.reservedCents);
} catch (e) {
  console.error("usage.get failed:", e instanceof Error ? e.message : e);
  process.exit(1);
}

try {
  const catalog = await client.catalog.usage();
  console.log("Jobs catalog:", JSON.stringify(catalog, null, 2));
} catch (e) {
  console.error("catalog.usage failed:", e instanceof Error ? e.message : e);
}