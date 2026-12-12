import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { clearSession } from "@/lib/session";

// POST /api/disconnect: signs the user out of this site. Their connection to your app stays until
// they remove it on predictasiax.com (Settings, Connected apps).
export async function POST() {
  await clearSession();
  return NextResponse.redirect(new URL("/", config.publicUrl).toString(), 303);
}
