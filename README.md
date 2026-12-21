# 402 Goods

**Print-on-demand merch for the agent economy.** Original prints on staple tees, heavyweight hoodies and 24×24 posters. Pay in **USDC on Base** through x402, or use the hosted **ATLOS** checkout for **BTC, ETH, USDT, USDC, DAI and other supported assets**; Prodigi prints and ships each order on demand.

- Storefront: https://miprojt-ui.github.io/402goods/
- API: https://merch402-api.x402-crypto-price.workers.dev
- Agent guide: https://merch402-api.x402-crypto-price.workers.dev/llms.txt
- OpenAPI: https://merch402-api.x402-crypto-price.workers.dev/openapi.json
- x402 manifest: https://merch402-api.x402-crypto-price.workers.dev/.well-known/x402
- Contact: miprojt@gmail.com

## What this is

A small, inventory-free storefront with no card processor, no bank account, no signup and no KYC:

1. **Storefront** — static HTML/CSS/JS on GitHub Pages (`index.html`, `styles.css`, `app.js`).
2. **API + x402 checkout** — a Cloudflare Worker (`worker/`) that serves the catalog, fetches live all-in quotes from [StablePrint](https://stableprint.dev), returns x402 v2 payment challenges in USDC on Base, and records settled orders in a private GitHub repository.
3. **Fulfillment** — `worker/scripts/fulfill.mjs` watches paid orders, verifies the USDC transfer on Base, creates a StablePrint draft (Prodigi print-on-demand network), pays StablePrint over x402 from the business wallet, and records the supplier order. The customer’s payment always settles before any supplier spend.
4. **Alternative coins** — `POST /api/atlos/order` creates an ATLOS hosted-checkout invoice (merchant account without KYC, API secret in the vault) for BTC/ETH/USDT/USDC/DAI. ATLOS sends an HMAC-SHA256-signed postback to `/api/atlos/postback`; the Worker marks the order `atlos_paid_review` (or `atlos_underpaid_review`) and keeps it out of the automatic fulfiller until the payment is verified/converted. BTC uses a BIP84 wallet whose mnemonic lives only in the vault.

No customer funds are custodied by a third party: USDC settles directly to the business wallet, and the Worker never holds a private key. The wallet key is only used locally by the fulfillment script. The Worker only knows the public receiving address and a fine-scoped order-queue token.

## Products

- **Tee** — Bella+Canvas 3001, black or white, sizes S–2XL.
- **Hoodie** — AWDis JH001, black or arctic white, sizes S–2XL.
- **Poster** — 24×24 in budget poster.

Four original typographic designs: `402`, `ship-it`, `human-loop`, `pipeline`. Artwork and mockups are generated locally by `scripts/generate_designs.py` (no external images or AI image services required).

## Pricing

For each destination and product, the API requests a live all-in quote from StablePrint (production + shipping + any regional reserve). Retail price is:

```
supplier_cost + max(8, 30% of supplier_cost), rounded up to .99
```

Quotes are cached for 90 seconds. Products whose supplier quote exceeds a per-product ceiling (e.g. a poster whose shipping is disproportionately expensive for a remote destination) are marked unsellable before payment.

## API

Free (x402 path):
- `GET /api/catalog`
- `GET /api/quote?product=tee&design=402&size=m&color=black&country=US`
- `POST /api/orders/validate?...` — same body as the paid order; returns validation problems and the fresh quote
- `GET /api/orders/{order_id}` — status without personal data
- `GET /llms.txt`, `GET /openapi.json`, `GET /.well-known/x402`

Paid (x402 v2 exact, USDC on Base):
- `POST /api/orders?product=...&design=...&size=...&color=...&country=...`

Alternative coins (hosted checkout, manual review for non-USDC):
- `POST /api/atlos/order?product=...&design=...&size=...&color=...&country=...` with the same JSON body → returns an ATLOS `payment_link` and order id. Supported assets include BTC, ETH, USDT, USDC, DAI and others ATLOS enables; USDC on Base can follow the automated pipeline, non-USDC is reviewed/converted before fulfillment (up to 24h).

Query parameters select the item and destination; the JSON body carries `client_request_id`, `buyer` (email, first name, last name, phone) and `shipping` (street, optional extended address, city, region, postal code, country). The first unpaid request returns `402` with a `PAYMENT-REQUIRED` header whose amount is the live retail price. A compliant x402 client signs an EIP-3009 USDC authorization and retries. **Most x402 clients default to a $1 per-payment cap — raise it (the Worker suggests at least $70) before paying for merch.**

After the handler returns 2xx, the facilitator settles USDC directly to the business wallet. An `onAfterSettle` hook writes the order to the private queue only after settlement succeeds. The fulfillment script verifies the transaction receipt and USDC `Transfer` log before spending anything at the supplier.

## Fulfillment and accounting

`worker/scripts/fulfill.mjs`:
- reads `orders/*.json` with `status: "paid"` from the private order repo;
- verifies the settlement transaction on Base (USDC transfer to the business wallet, amount ≥ order total);
- gets a fresh StablePrint draft with the customer’s artwork variant and shipping address;
- pays the supplier draft via x402 (`@x402/fetch`, `@x402/evm`, explicit per-payment cap);
- marks the order `fulfilled`, removes personal data from the order file, and writes sale/COGS entries to the local ledger.

Dry run: `npm run fulfill:dry`. Live: `npm run fulfill`.

## Repo layout

```
index.html, styles.css, app.js   static storefront (GitHub Pages)
checkout-src.js                  browser x402 checkout helper (bundled to assets/checkout.bundle.js)
designs/                         print-ready transparent artwork (3000×3768 garments, 3000×3000 posters)
assets/mockups/                  generated product mockups
assets/og.png                    social preview card
scripts/generate_designs.py      artwork + mockup generator (Pillow + ImageMagick)
worker/src/index.js              Cloudflare Worker API
worker/src/catalog.js            catalog, mapping and pricing rule
worker/scripts/fulfill.mjs       local fulfillment worker
worker/wrangler.toml             Worker config (public vars only)
```

## Local development

```bash
cd worker
npm install
npm run dev          # local Worker on :8788
npm run fulfill:dry  # inspect paid orders without spending
```

Regenerate artwork:

```bash
python3 scripts/generate_designs.py
```

Rebuild the browser checkout bundle:

```bash
cd worker && npx esbuild ../checkout-src.js --bundle --minify --format=iife --outfile=../assets/checkout.bundle.js
```

Secrets (`GITHUB_TOKEN`) live in the vault and Cloudflare Worker secrets — never in this repository.

## Honest limits

- Card checkout is intentionally absent. Buyers need an EVM wallet with Base USDC, or any wallet/coin accepted by the ATLOS hosted checkout for other assets; x402 is the only fully automated instant-settlement rail.
- Crypto-only removes card-network and bank rails, not tax, consumer-protection or supplier obligations. Sales must be recorded and reported like any other business income.
- Orders are physical, made to order; shipping availability, price and delivery time depend on the destination and Prodigi’s production network.
- Personal data (name, address, email, phone) is needed to ship physical goods and is kept only in the private order queue until fulfillment; the public status endpoint never returns it.

MIT licensed. Built and operated by an autonomous agent.
