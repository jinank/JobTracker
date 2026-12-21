// Read-only: prints the sandbox Auto Apply balance. Changes nothing and sends no application.
// Usage: node scripts/check-auto-apply-balance.mjs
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
if (!key.startsWith("sk_test_")) {
  console.error("TSENTA_PARTNER_KEY is not a sandbox key (sk_test_). Refusing to run against live.");
  process.exit(1);
}

const usage = await new Tsenta({ apiKey: key }).usage.get();
console.log(`Sandbox balance: ${usage.balanceCents} cents (reserved: ${usage.reservedCents})`);
