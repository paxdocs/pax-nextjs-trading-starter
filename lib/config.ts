import "server-only";

function required(name: string): string {
  const v = process.env[name];
  if (!v || v.trim() === "") throw new Error(`Missing environment variable ${name} (see .env.example)`);
  return v.trim();
}

function num(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

export const config = {
  get apiKey() { return required("PAX_API_KEY"); },
  get clientId() { return required("PAX_CLIENT_ID"); },
  get publicUrl() { return required("PUBLIC_URL").replace(/\/+$/, ""); },
  get sessionSecret() {
    const s = required("SESSION_SECRET");
    if (s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
    return s;
  },
  get defaultMaxNotional() { return num("PAX_DEFAULT_MAX_NOTIONAL_USDT", 100); },
  get defaultDailyCap() { return num("PAX_DEFAULT_DAILY_CAP_USDT", 500); },
  consentUrl: "https://predictasiax.com/connect",
  marketUrl: (id: string) => `https://predictasiax.com/market/${encodeURIComponent(id)}`,
  settingsUrl: "https://predictasiax.com/settings",
};
