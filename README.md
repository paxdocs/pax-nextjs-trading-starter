# PredictAsiaX Next.js trading starter

A white-label prediction-market site on top of the PredictAsiaX API. Visitors browse markets,
connect their own PredictAsiaX account, and trade from your site. Orders run on the visitor's
own account and balance, within the limits they approved; your builder is the execution builder
for every fill.

- Market list with search and categories, market pages with the order book and live quotes
- Connect / disconnect with the PredictAsiaX consent page (no passwords or keys on your side)
- Order form (amount + limit price), portfolio with positions and open orders, cancel
- Next.js App Router, server-side API key, signed http-only session cookie, no database

## How it works

```
browser ──> your Next.js server ──(API key + on_behalf_of=pxu_...)──> api.predictasiax.com
               │
               └─ /api/connect ──> predictasiax.com/connect (user approves, sets limits)
                  /pax/callback <── pax_account=pxu_..., connection_id, state
```

Your API key never reaches the browser. After the visitor approves, the callback checks the
connection against `GET /v1/delegations/received` and stores only the account reference
(`pxu_...`) in a signed cookie. Every order is sent from the server with `on_behalf_of` set to it.

## Setup

1. **Get an API key and an app.** In the [Builder Portal](https://builder.predictasiax.com), create
   an app (you get a `client_id`, `app_...`) and an API key with the scopes `markets:read`,
   `orders:create`, `orders:cancel` and `portfolio:read`.
2. **Register the callback.** Add `<PUBLIC_URL>/pax/callback` to the app's redirect URIs, for local
   development `http://localhost:3000/pax/callback`:

   ```bash
   curl -X PATCH https://api.predictasiax.com/v1/apps/<app_id> \
     -H "Authorization: Bearer $PAX_API_KEY" -H "Content-Type: application/json" \
     -d '{"redirect_uris": ["http://localhost:3000/pax/callback", "https://yoursite.com/pax/callback"]}'
   ```

   The key needs `builder:apps:write` for this call (or do it from a Builder Portal session).
3. **Configure.**

   ```bash
   cp .env.example .env.local   # then fill it in
   npm install
   npm run dev                  # http://localhost:3000
   ```

## Environment

| Variable | |
|---|---|
| `PAX_API_KEY` | Your API key. Server only. |
| `PAX_CLIENT_ID` | Your app's `client_id`. |
| `PUBLIC_URL` | This site's URL, no trailing slash. `PUBLIC_URL/pax/callback` must be registered. |
| `SESSION_SECRET` | At least 32 random characters (`openssl rand -hex 32`). Signs the session cookie. |
| `NEXT_PUBLIC_SITE_NAME` | Shown in the header and page title. |
| `PAX_DEFAULT_MAX_NOTIONAL_USDT`, `PAX_DEFAULT_DAILY_CAP_USDT` | Optional. Limits pre-filled on the consent page; the visitor can change them. |

## Builder fee

If you set a builder fee in the Builder Portal, each visitor has to approve it before your
orders for them go through. Until they do, orders return `403 BUILDER_FEE_NOT_APPROVED`, and the
order form tells them where to approve it (predictasiax.com, Settings, Connected apps).

## Where things are

| Path | |
|---|---|
| `app/page.tsx` | Market list, search, categories |
| `app/markets/[id]/page.tsx` | Market page: prices, order book, order form |
| `app/portfolio/page.tsx` | Positions and open orders |
| `app/api/connect`, `app/pax/callback`, `app/api/disconnect` | Connecting an account |
| `app/api/orders`, `app/api/quote` | Placing and cancelling orders, quotes |
| `components/OrderForm.tsx` | The order form (client component) |
| `lib/pax.ts` | The API client ([`@predictasiax/api`](https://www.npmjs.com/package/@predictasiax/api)) |
| `lib/session.ts` | Signed session cookie and connect state |
| `lib/markets.ts` | Market reads with a short in-process cache |

Multi-outcome markets are listed and link to predictasiax.com; the order form handles YES/NO
markets.

## Deploy

Any host that runs Node.js 20 or later: `npm run build && npm start`. Set the same environment
variables there, and register the production callback URL (step 2).

## Docs

- [Builders guide](https://docs.predictasiax.com/builders): app connections, builder fees, scopes
- [Getting started](https://docs.predictasiax.com/getting-started)
- [Error codes](https://docs.predictasiax.com/errors)

## License

MIT
