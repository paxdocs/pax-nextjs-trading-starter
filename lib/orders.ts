import { data } from "./pax";

/** One order in a single shape. Live keys return `id`/`price` and upper-case values; sandbox
 *  keys return `order_id`/`limit_price`; a new order may come wrapped in `order`. */
export type OrderView = {
  id: string; market_id: string; action: string; side: string; price: string;
  size: string; filled_size: string; status: string; created_at_ms: number | null;
};

export type PositionView = { market_id: string; side: string; shares: string; avg_price: string; cost: string | null };

const OPEN = new Set(["open", "partially_filled"]);
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export function orderView(raw: unknown): OrderView {
  const d = data<Record<string, any>>(raw) ?? {};
  const o: Record<string, any> = d.order && typeof d.order === "object" ? d.order : d;
  return {
    id: str(o.id ?? o.order_id),
    market_id: str(o.market_id),
    action: str(o.action || "buy").toUpperCase(),
    side: str(o.side).toUpperCase(),
    price: str(o.price ?? o.limit_price),
    size: str(o.size),
    filled_size: str(o.filled_size),
    status: str(o.status).toLowerCase(),
    created_at_ms: typeof o.created_at_ms === "number" ? o.created_at_ms : null,
  };
}

/** The open orders in a GET /v1/orders response (filtered here too, whatever the server did). */
export function openOrders(res: unknown): OrderView[] {
  const rows = data<{ orders?: unknown[] }>(res)?.orders ?? [];
  return rows.map(orderView).filter((o) => o.id && OPEN.has(o.status));
}

export function positionViews(res: unknown): PositionView[] {
  const rows = data<{ positions?: Record<string, any>[] }>(res)?.positions ?? [];
  return rows.map((p) => ({
    market_id: str(p.market_id),
    side: str(p.side).toUpperCase(),
    shares: str(p.lots ?? p.shares),
    avg_price: str(p.avg_price),
    cost: p.notional ?? p.cost_notional_usdt ?? null,
  }));
}
