import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { data, pax } from "@/lib/pax";
import { setSession, takeConnectState } from "@/lib/session";

type Delegation = { delegation_id: string; delegator_id: string; delegator_type: string; scopes: string[] };

function back(path: string, status: string) {
  const u = new URL(path, config.publicUrl);
  u.searchParams.set("connect", status);
  return NextResponse.redirect(u.toString(), 303);
}

// PredictAsiaX redirects here after the consent page:
//   approved: ?pax_account=pxu_...&connection_id=...&scope=...&state=...
//   declined: ?error=access_denied&state=...
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const returnTo = await takeConnectState(q.get("state"));
  if (!returnTo) return back("/", "expired");
  if (q.get("error")) return back(returnTo, "declined");

  const account = q.get("pax_account") || "";
  const connectionId = q.get("connection_id") || "";
  if (!account.startsWith("pxu_") || !connectionId) return back(returnTo, "failed");

  // The query string comes through the user's browser, so it is checked against your live
  // connections before it is trusted: the connection must exist, belong to your builder and be for
  // this account.
  try {
    const res = await pax().request("GET", "/v1/delegations/received");
    const list = (data<{ delegations?: Delegation[] }>(res).delegations ?? []);
    const live = list.find((d) => d.delegation_id === connectionId && d.delegator_id === account && d.delegator_type === "user");
    if (!live) return back(returnTo, "failed");
    await setSession({ account, connectionId, scope: live.scopes ?? [] });
  } catch {
    return back(returnTo, "failed");
  }
  return back(returnTo, "ok");
}
