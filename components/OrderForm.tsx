"use client";

import { useEffect, useState } from "react";

type Fill = { shares: number | string; avg_price: string | null; worst_price: string | null; total_usdt: string; fee_usdt: string; filled_all: boolean };

const HINTS: Record<string, string> = {
  BUILDER_FEE_NOT_APPROVED: "This site charges a builder fee that your account has not approved yet. Approve it on predictasiax.com in Settings, Connected apps, then try again.",
  BUILDER_FEE_EXCEEDS_APPROVAL: "This site's builder fee is above the maximum you approved. Raise it on predictasiax.com in Settings, Connected apps, then try again.",
  DELEGATION_MISSING: "Your connection to this site has ended. Sign out and connect again.",
  INSUFFICIENT_BALANCE: "Your PredictAsiaX balance is too low for this order.",
};

const clampPrice = (p: number) => Math.min(0.9999, Math.max(0.0001, p));

export default function OrderForm({ marketId, yes, no }: { marketId: string; yes?: number; no?: number }) {
  const [side, setSide] = useState<"yes" | "no">("yes");
  const [amount, setAmount] = useState("10");
  const [price, setPrice] = useState("");
  const [priceTouched, setPriceTouched] = useState(false);
  const [fill, setFill] = useState<Fill | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  // Price what `amount` buys now. The limit price follows the quote until the user edits it.
  useEffect(() => {
    const a = Number(amount);
    if (!(a > 0)) { setFill(null); setQuoting(false); return; }
    setQuoting(true);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/quote?market_id=${encodeURIComponent(marketId)}&side=${side}&amount=${a}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((j) => {
          const f: Fill | null = j?.data?.fill ?? j?.fill ?? null;
          setFill(f);
          setQuoting(false);
          if (!priceTouched) {
            const fallback = side === "yes" ? yes : no;
            const p = f && Number(f.shares) > 0 && f.worst_price ? Number(f.worst_price) : fallback;
            if (p !== undefined && Number.isFinite(p)) setPrice(clampPrice(p).toFixed(4).replace(/0+$/, "").replace(/\.$/, ""));
          }
        })
        .catch((e) => { if (e?.name !== "AbortError") setQuoting(false); });
    }, 300);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [marketId, side, amount, priceTouched, yes, no]);

  const p = Number(price);
  const size = p > 0 && p < 1 ? Math.floor((Number(amount) / p) * 100) / 100 : 0;
  const canBuyNow = !!fill && Number(fill.shares) > 0;

  async function submit() {
    if (!(size > 0)) return;
    setBusy(true);
    setResult(null);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ market_id: marketId, side, price: String(p), size: String(size) }),
      });
      const j = await r.json();
      if (!r.ok) {
        const code = j?.error?.code as string | undefined;
        setResult({ ok: false, text: (code && HINTS[code]) || j?.error?.message || "The order was not placed." });
      } else {
        const st = j?.order?.status ? ` Status: ${String(j.order.status).toLowerCase()}.` : "";
        setResult({ ok: true, text: `Order placed: ${size} ${side.toUpperCase()} shares at up to ${p}.${st}` });
      }
    } catch {
      setResult({ ok: false, text: "Network error. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  const pick = (s: "yes" | "no") => { setSide(s); setPriceTouched(false); setFill(null); };
  return (
    <div>
      <div className="tabs">
        <button className={side === "yes" ? "on yes" : ""} onClick={() => pick("yes")} type="button">Yes {yes !== undefined ? `${Math.round(yes * 100)}c` : ""}</button>
        <button className={side === "no" ? "on no" : ""} onClick={() => pick("no")} type="button">No {no !== undefined ? `${Math.round(no * 100)}c` : ""}</button>
      </div>
      <div className="field">
        <label htmlFor="amount">Amount (USDT)</label>
        <input id="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="price">Limit price (0.0001 to 0.9999)</label>
        <input id="price" inputMode="decimal" value={price} onChange={(e) => { setPrice(e.target.value); setPriceTouched(true); }} />
      </div>
      {quoting ? (
        <p className="note">Getting the price...</p>
      ) : canBuyNow ? (
        <p className="note">
          Buying now: about {Number(fill!.shares).toFixed(2)} shares at an average of {fill!.avg_price} (fee {fill!.fee_usdt} USDT).
          {!fill!.filled_all && " Not all of it can fill at the current prices; the rest waits on the order book."}
        </p>
      ) : (
        <p className="note">No one is selling {side.toUpperCase()} right now. Your order waits on the order book at your price until it fills or you cancel it.</p>
      )}
      <button type="button" onClick={submit} disabled={busy || quoting || !(size > 0)} style={{ width: "100%" }}>
        {busy ? "Placing..." : size > 0 ? `Buy ${size} ${side.toUpperCase()} at ${p}` : `Buy ${side.toUpperCase()}`}
      </button>
      {result && <p className={result.ok ? "ok" : "err"}>{result.text}</p>}
      <p className="note">Orders run on your own PredictAsiaX account, within the limits you approved.</p>
    </div>
  );
}
