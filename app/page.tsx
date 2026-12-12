import Link from "next/link";
import { getCategories, searchMarkets, topMarkets, type Market } from "@/lib/markets";
import { date, pct, usd } from "@/lib/format";

// Rendered on each request; lib/markets.ts caches the API calls for 30 seconds.
export const dynamic = "force-dynamic";

const CONNECT_MESSAGES: Record<string, { cls: string; text: string }> = {
  ok: { cls: "ok", text: "Your PredictAsiaX account is connected." },
  declined: { cls: "err", text: "You declined the connection." },
  expired: { cls: "err", text: "The connection request expired. Please try again." },
  failed: { cls: "err", text: "The connection could not be confirmed. Please try again." },
};

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const category = (sp.category ?? "").trim();
  const [markets, categories] = await Promise.all([
    q || category ? searchMarkets(q, category) : topMarkets(),
    getCategories(),
  ]);
  const msg = sp.connect ? CONNECT_MESSAGES[sp.connect] : null;

  return (
    <>
      {msg && <div className={`banner ${msg.cls}`}>{msg.text}</div>}
      <form className="bar" action="/" method="get">
        <input name="q" defaultValue={q} placeholder="Search markets" />
        <select name="category" defaultValue={category}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button type="submit">Search</button>
      </form>
      <h2>{q || category ? "Results" : "Most traded"}</h2>
      {markets.length === 0 ? <p className="note">No open markets match.</p> : (
        <div className="grid">{markets.map((m) => <MarketCard key={m.id} m={m} />)}</div>
      )}
    </>
  );
}

function MarketCard({ m }: { m: Market }) {
  const p = (m.prices ?? {}) as Record<string, number>;
  return (
    <Link href={`/markets/${encodeURIComponent(m.id)}`} className="card">
      <h3>{m.title}</h3>
      {typeof p.yes === "number" && (
        <div className="prices">
          <span className="pill yes">Yes {pct(p.yes)}</span>
          <span className="pill no">No {pct(p.no)}</span>
        </div>
      )}
      <div className="meta">
        {m.category && <span>{m.category}</span>}
        <span>Vol {usd(m.volume_usdt ?? m.volume_usd)}</span>
        {m.closes_at_ms ? <span>Closes {date(m.closes_at_ms)}</span> : null}
      </div>
    </Link>
  );
}
