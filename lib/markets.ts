import "server-only";
import { data, pax } from "./pax";

export type Market = {
  id: string;
  title: string;
  category?: string | null;
  question?: string | null;
  prices?: { yes?: number; no?: number } | Record<string, number> | null;
  volume_usd?: string | null;
  volume_usdt?: string | null;
  status?: string;
  closes_at_ms?: number | null;
};

export type BookLevel = { price: string; size: number | string };
export type Book = { bids: BookLevel[]; asks: BookLevel[]; mid?: string | null };

// A small per-process cache, so a busy page does not spend your API key's rate limit.
const cache = new Map<string, { at: number; value: Promise<unknown> }>();
function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as Promise<T>;
  const value = load();
  cache.set(key, { at: Date.now(), value });
  value.catch(() => cache.delete(key));
  if (cache.size > 500) cache.delete(cache.keys().next().value as string);
  return value;
}

/** A YES / NO market: the only kind this starter's order form trades. */
export function isBinary(m: Market): boolean {
  const p = m.prices as Record<string, unknown> | null | undefined;
  return !!p && typeof p.yes === "number" && typeof p.no === "number";
}

/** Markets matching a search or a category, newest first. */
export function searchMarkets(q: string, category: string): Promise<Market[]> {
  return cached(`search:${q}:${category}`, 30_000, async () => {
    const page = await pax().markets.list({ q: q || undefined, category: category || undefined, limit: 30 });
    return (page.data ?? []) as unknown as Market[];
  });
}

/** The most traded open markets, with their current prices. */
export function topMarkets(limit = 24): Promise<Market[]> {
  return cached(`top:${limit}`, 30_000, async () => {
    const res = await pax().request("GET", "/v1/markets/top-volume", { query: { limit } });
    const rows = (data<{ markets?: Market[] }>(res).markets ?? []).filter((m) => m.status === "open");
    const full = await Promise.all(rows.map((m): Promise<Market | null> =>
      getMarket(m.id).then((x) => ({ ...x, volume_usdt: m.volume_usdt ?? x.volume_usd })).catch(() => null)));
    return full.filter((m): m is Market => m !== null);
  });
}

export function getMarket(id: string): Promise<Market> {
  return cached(`market:${id}`, 10_000, async () => {
    const res = await pax().markets.retrieve(id);
    const d = data<Market | { market: Market }>(res);
    return "market" in d ? d.market : d;
  });
}

export async function getBook(id: string): Promise<Book | null> {
  try {
    const res = await pax().markets.orderbook(id);
    const d = data<Book>(res);
    return Array.isArray(d?.bids) ? d : null;
  } catch {
    return null;
  }
}

export function getCategories(): Promise<string[]> {
  return cached("categories", 300_000, async () => {
    const res = await pax().markets.categories();
    const rows = data<{ categories?: { category: string }[] }>(res).categories ?? [];
    return rows.map((c) => c.category);
  }).catch(() => []);
}
