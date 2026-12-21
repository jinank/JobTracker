import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isAdminSession } from "@/lib/isAdmin";
import { checkTsentaPartnerHealth } from "@/lib/tsenta/health";

/** Admin-only: partner key, catalog access, webhook secret flag (no secret values). */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!isAdminSession(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const result = await checkTsentaPartnerHealth();
  if (result.ok) {
    return NextResponse.json(result);
  }

  return NextResponse.json(result, {
    status: result.code === "not_configured" ? 503 : 502,
  });
}