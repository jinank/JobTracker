// Read-only Supabase check for one user's Auto Apply readiness.
// Usage: node scripts/check-user-auto-apply.mjs user@example.com
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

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

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: node scripts/check-user-auto-apply.mjs user@example.com");
  process.exit(1);
}

const { createClient } = await import("@supabase/supabase-js");
const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const sb = createClient(url, key);
const { data: user, error: uerr } = await sb
  .from("users")
  .select("id, email, auto_apply_credits, apply_profile, resume_storage_path, created_at")
  .eq("email", email)
  .maybeSingle();

if (uerr) {
  console.error(uerr.message);
  process.exit(1);
}
if (!user) {
  console.log(JSON.stringify({ email, found: false }, null, 2));
  process.exit(0);
}

const { count: appCount } = await sb
  .from("tsenta_applications")
  .select("*", { count: "exact", head: true })
  .eq("user_id", user.id);

const profile = user.apply_profile && typeof user.apply_profile === "object" ? user.apply_profile : null;

console.log(
  JSON.stringify(
    {
      email: user.email,
      userId: user.id,
      auto_apply_credits: user.auto_apply_credits ?? 0,
      tsenta_application_count: appCount ?? 0,
      apply_profile: profile
        ? {
            has_name: Boolean(profile.firstName && profile.lastName),
            has_phone: Boolean(profile.phone),
            has_resume: Boolean(user.resume_storage_path),
          }
        : user.resume_storage_path
          ? { partial: true, has_resume: true }
          : null,
    },
    null,
    2
  )
);