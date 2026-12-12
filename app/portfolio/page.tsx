import Link from "next/link";
import { redirect } from "next/navigation";
import { data, pax } from "@/lib/pax";
import { getSession } from "@/lib/session";
import { date } from "@/lib/format";
import { getMarket } from "@/lib/markets";

export const dynamic = "force-dynamic";

type Position = { market_id: string; side: string; lots: number | string; avg_price: string; notional?: string };
type Order = { id: string; market_id: string; side: string; action: string; kind: string; price: string; size: string; filled_size: string; status: string; created_at_ms: number };

export default async function Portfolio({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const session = await getSession();
  if (!session) redirect("/api/connect?return_to=/portfolio");
  const sp = await searchParams;

  const [posRes, ordRes] = await Promise.all([
    pax().account.positions({ onBehalfOf: session.account }).catch(() => null),
    pax().orders.list({ status: ["open", "partially_filled"], onBehalfOf: session.account, limit: 50 }).catch(() => null),
  ]);
  const positions = (data<{ positions?: Position[] }>(posRes ?? {}).positions ?? []).slice(0, 100);
  const orders = ((ordRes as { data?: { orders?: Order[] } } | null)?.data?.orders ?? (ordRes as { orders?: Order[] } | null)?.orders ?? []);
  const ids = [...new Set([...positions.map((p) => p.market_id), ...orders.map((o) => o.market_id)])];
  const titles = new Map(await Promise.all(ids.map(async (id) => [id, await getMarket(id).then((m) => m.title).catch(() => id)] as const)));
  const title = (id: string) => titles.get(id) ?? id;

  return (
    <>
      {sp.error && <div className="banner err">The order could not be cancelled ({sp.error}).</div>}
      {sp.cancelled && <div className="banner ok">Order cancelled.</div>}
      <h2>Positions</h2>
      {posRes === null ? (
        <p className="note">Positions are not available. Your connection may not include read_positions.</p>
      ) : positions.length === 0 ? <p className="note">No open positions.</p> : (
        <table>
          <thead><tr><th>Market</th><th>Side</th><th className="num">Shares</th><th className="num">Avg price</th><th className="num">Cost</th></tr></thead>
          <tbody>{positions.map((p, i) => (
            <tr key={i}>
              <td><Link href={`/markets/${encodeURIComponent(p.market_id)}`}>{title(p.market_id)}</Link></td>
              <td>{p.side}</td><td className="num">{p.lots}</td><td className="num">{p.avg_price}</td><td className="num">{p.notional ?? "-"}</td>
            </tr>
          ))}</tbody>
        </table>
      )}
      <h2 style={{ marginTop: 32 }}>Open orders</h2>
      {orders.length === 0 ? <p className="note">No open orders placed through this site.</p> : (
        <table>
          <thead><tr><th>Market</th><th>Side</th><th className="num">Price</th><th className="num">Filled / size</th><th>Placed</th><th></th></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={o.id}>
              <td><Link href={`/markets/${encodeURIComponent(o.market_id)}`}>{title(o.market_id)}</Link></td>
              <td>{o.action} {o.side}</td><td className="num">{o.price}</td><td className="num">{o.filled_size} / {o.size}</td><td>{date(o.created_at_ms)}</td>
              <td>
                <form action={`/api/orders/${encodeURIComponent(o.id)}/cancel`} method="post"><button type="submit" className="ghost">Cancel</button></form>
              </td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </>
  );
}
