import { NextRequest, NextResponse } from "next/server";
import { pax, toApiError } from "@/lib/pax";
import { getSession } from "@/lib/session";
import { openOrders, orderView } from "@/lib/orders";

const DECIMAL = /^\d+(\.\d+)?$/;

// POST /api/orders  { market_id, side: "yes" | "no", price, size }
// A limit buy on the connected user's own account. Your builder is the execution builder for the
// fill, and the user's own limits (per order, per 24h, markets, expiry) are checked by PredictAsiaX.
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: { code: "NOT_CONNECTED", message: "Connect your PredictAsiaX account first." } }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { code: "VALIDATION_FAILED", message: "Invalid JSON body." } }, { status: 400 });
  }
  const marketId = String(body.market_id ?? "");
  const side = body.side === "yes" || body.side === "no" ? body.side : null;
  const price = String(body.price ?? "");
  const size = String(body.size ?? "");
  if (!marketId || !side || !DECIMAL.test(price) || !DECIMAL.test(size)) {
    return NextResponse.json({ error: { code: "VALIDATION_FAILED", message: "market_id, side, price and size are required." } }, { status: 400 });
  }
  const p = Number(price);
  if (p <= 0 || p >= 1 || Number(size) <= 0) {
    return NextResponse.json({ error: { code: "VALIDATION_FAILED", message: "Price must be between 0 and 1 and size above 0." } }, { status: 400 });
  }

  try {
    const res = await pax().orders.place({ marketId, side, price, size, onBehalfOf: session.account });
    return NextResponse.json({ order: orderView(res) });
  } catch (e) {
    const err = toApiError(e);
    return NextResponse.json({ error: err }, { status: err.status });
  }
}

// GET /api/orders: the connected user's open orders.
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: { code: "NOT_CONNECTED", message: "Connect your PredictAsiaX account first." } }, { status: 401 });
  try {
    const res = await pax().orders.list({ status: ["open", "partially_filled"], onBehalfOf: session.account, limit: 50 });
    return NextResponse.json({ orders: openOrders(res) });
  } catch (e) {
    const err = toApiError(e);
    return NextResponse.json({ error: err }, { status: err.status });
  }
}
