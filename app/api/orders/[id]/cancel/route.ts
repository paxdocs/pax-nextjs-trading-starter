import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { pax, toApiError } from "@/lib/pax";
import { getSession } from "@/lib/session";

// POST /api/orders/{id}/cancel: cancels an open order of the connected user. Your app can cancel
// only the orders it placed.
export async function POST(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: { code: "NOT_CONNECTED", message: "Connect your PredictAsiaX account first." } }, { status: 401 });
  const { id } = await ctx.params;
  const back = new URL("/portfolio", config.publicUrl);
  try {
    await pax().orders.cancelFor(id, { onBehalfOf: session.account });
    back.searchParams.set("cancelled", id);
  } catch (e) {
    back.searchParams.set("error", toApiError(e).code);
  }
  return NextResponse.redirect(back.toString(), 303);
}
