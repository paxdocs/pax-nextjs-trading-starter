import { notFound } from "next/navigation";
import { PaxNotFoundError } from "@predictasiax/api";
import { config } from "@/lib/config";
import { date, pct, usd } from "@/lib/format";
import { getBook, getMarket, isBinary, type Market } from "@/lib/markets";
import { getSession } from "@/lib/session";
import OrderForm from "@/components/OrderForm";

export const dynamic = "force-dynamic";

export default async function MarketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let market: Market;
  try {
    market = await getMarket(decodeURIComponent(id));
  } catch (e) {
    if (e instanceof PaxNotFoundError) notFound();
    throw e;
  }
  const [book, session] = await Promise.all([getBook(market.id), getSession()]);
  const p = (market.prices ?? {}) as Record<string, number>;
  const binary = isBinary(market);

  return (
    <div className="cols">
      <section>
        <h1 style={{ fontSize: 22, marginTop: 0 }}>{market.title}</h1>
        <div className="meta">
          {market.category && <span>{market.category}</span>}
          <span>Vol {usd(market.volume_usd)}</span>
          {market.closes_at_ms ? <span>Closes {date(market.closes_at_ms)}</span> : null}
          <span>Status {market.status}</span>
        </div>
        {binary && (
          <div className="prices" style={{ margin: "16px 0" }}>
            <span className="pill yes">Yes {pct(p.yes)}</span>
            <span className="pill no">No {pct(p.no)}</span>
          </div>
        )}
        {market.question && market.question !== market.title && <p>{market.question}</p>}
        {book && (
          <div className="card" style={{ marginTop: 16 }}>
            <h3>Order book (Yes)</h3>
            <BookTable book={book} />
          </div>
        )}
      </section>
      <aside className="card">
        {!binary ? (
          <p className="note">
            This market has more than two outcomes. Trade it on{" "}
            <a href={config.marketUrl(market.id)} style={{ color: "var(--accent)" }}>predictasiax.com</a>.
          </p>
        ) : market.status !== "open" ? (
          <p className="note">This market is not open for trading.</p>
        ) : session ? (
          <OrderForm marketId={market.id} yes={p.yes} no={p.no} />
        ) : (
          <>
            <p className="note">Connect your PredictAsiaX account to trade. You set your own limits, and your funds never leave your account.</p>
            <a className="btn" href={`/api/connect?return_to=${encodeURIComponent(`/markets/${encodeURIComponent(market.id)}`)}`}>Connect account</a>
          </>
        )}
      </aside>
    </div>
  );
}

function BookTable({ book }: { book: { bids: { price: string; size: number | string }[]; asks: { price: string; size: number | string }[] } }) {
  const asks = [...book.asks].slice(0, 8).reverse();
  const bids = book.bids.slice(0, 8);
  return (
    <table>
      <thead><tr><th>Side</th><th className="num">Price</th><th className="num">Shares</th></tr></thead>
      <tbody>
        {asks.map((l, i) => <tr key={`a${i}`}><td style={{ color: "var(--no)" }}>Ask</td><td className="num">{l.price}</td><td className="num">{l.size}</td></tr>)}
        {bids.map((l, i) => <tr key={`b${i}`}><td style={{ color: "var(--yes)" }}>Bid</td><td className="num">{l.price}</td><td className="num">{l.size}</td></tr>)}
      </tbody>
    </table>
  );
}
