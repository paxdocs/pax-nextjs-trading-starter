export function pct(p: unknown): string {
  const n = Number(p);
  if (!Number.isFinite(n)) return "-";
  return `${(n * 100).toFixed(n < 0.1 || n > 0.9 ? 1 : 0)}%`;
}

export function usd(v: unknown): string {
  const n = Number(v);
  if (!Number.isFinite(n)) return "-";
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

export function date(ms: unknown): string {
  const n = Number(ms);
  return Number.isFinite(n) && n > 0 ? new Date(n).toISOString().slice(0, 10) : "-";
}
