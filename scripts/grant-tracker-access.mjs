/**
 * Grant unlimited tracker access (paid / active).
 * Usage: node scripts/grant-tracker-access.mjs email@example.com
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnvLocal() {
  const envPath = path.join(__dirname, "..", ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

async function main() {
  const email = (process.argv[2] || "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    console.error("Usage: node scripts/grant-tracker-access.mjs email@example.com");
    process.exit(1);
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  const sb = createClient(url, key);
  const { data: existing, error: findErr } = await sb
    .from("users")
    .select("id, email, paid, subscription_status, student_verified")
    .eq("email", email)
    .maybeSingle();

  if (findErr) {
    console.error(findErr.message);
    process.exit(1);
  }

  const now = new Date().toISOString();
  const patch = {
    paid: true,
    paid_at: now,
    subscription_status: "active",
  };

  if (!existing) {
    const { data, error } = await sb
      .from("users")
      .insert({ email, name: "", ...patch })
      .select("id, email, paid, subscription_status, student_verified")
      .single();
    if (error) {
      console.error(error.message);
      process.exit(1);
    }
    console.log(JSON.stringify({ created: true, before: null, after: data }));
    return;
  }

  const { data, error } = await sb
    .from("users")
    .update(patch)
    .eq("id", existing.id)
    .select("id, email, paid, subscription_status, student_verified")
    .single();

  if (error) {
    console.error(error.message);
    process.exit(1);
  }

  console.log(
    JSON.stringify({
      created: false,
      before: existing,
      after: data,
    })
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
