import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { newConnectState, safeReturnTo } from "@/lib/session";

// GET /api/connect?return_to=/markets/abc
// Sends the user to the PredictAsiaX consent page. They sign in there, see your app, set their own
// limits and approve; PredictAsiaX then sends them back to /pax/callback.
export async function GET(req: NextRequest) {
  const returnTo = safeReturnTo(req.nextUrl.searchParams.get("return_to"));
  const state = await newConnectState(returnTo);
  const u = new URL(config.consentUrl);
  u.searchParams.set("client_id", config.clientId);
  u.searchParams.set("redirect_uri", `${config.publicUrl}/pax/callback`);
  u.searchParams.set("scope", "trade read_positions");
  u.searchParams.set("state", state);
  u.searchParams.set("max_notional_usdt", String(config.defaultMaxNotional));
  u.searchParams.set("daily_notional_cap", String(config.defaultDailyCap));
  // Spaces as %20, as in the consent page examples.
  return NextResponse.redirect(u.toString().replace(/\+/g, "%20"), 303);
}
