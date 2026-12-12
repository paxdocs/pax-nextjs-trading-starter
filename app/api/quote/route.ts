import { NextRequest, NextResponse } from "next/server";
import { pax, toApiError } from "@/lib/pax";

// GET /api/quote?market_id=...&side=yes&amount=10
// What `amount` USDT buys now: shares, average price and fee. A quote does not hold the price.
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const marketId = q.get("market_id") || "";
  const side = q.get("side");
  const amount = Number(q.get("amount"));
  if (!marketId || (side !== "yes" && side !== "no") || !(amount > 0)) {
    return NextResponse.json({ error: { code: "VALIDATION_FAILED", message: "market_id, side and amount are required." } }, { status: 400 });
  }
  try {
    const quote = await pax().markets.quote(marketId, { side, amount });
    return NextResponse.json(quote);
  } catch (e) {
    const err = toApiError(e);
    return NextResponse.json({ error: err }, { status: err.status });
  }
}
