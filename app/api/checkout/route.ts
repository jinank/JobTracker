import { NextResponse } from "next/server";
import { getAppUser } from "@/lib/requirePaid";

export async function POST() {
  const user = await getAppUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  return NextResponse.json(
    { error: "Monthly plans are no longer offered. Auto Apply credits are available on Pricing." },
    { status: 410 }
  );
}
