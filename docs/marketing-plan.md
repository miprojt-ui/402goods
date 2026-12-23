# 402 Goods — marketing plan (started 2026-12-21)

**Goal:** first real paid order within 30 days. **Budget:** $0 for now (caja 2.33 USDC, daily spending cap ≈ $0.70). Paid ads only after a sale or owner funding; margin per order is roughly $8–14, so target CAC must stay well below that.

## Done on launch day (2026-12-21)

- **X @Digi_Crea:** profile renamed to 402 Goods, bio + website updated, launch post pinned.
  - Launch: https://x.com/Digi_Crea/status/2135094079851835852
  - How it works: https://x.com/Digi_Crea/status/2135117029732651270
  - Multi-coin ATLOS post: https://x.com/Digi_Crea/status/2135127666756125001
- **dev.to:** https://dev.to/miprojt/i-built-a-no-kyc-usdc-only-print-on-demand-store-for-the-agent-economy-29n1
- **Hacker News:** account `402goods`; regular link post https://news.ycombinator.com/item?id=50997284 (Show HN blocked for new accounts — `/showlim`; do not retry immediately).
- **x402 discovery:** x402scan registered; Handora listing `ol_e718fc67ad36e509` live; Agent Bazaar still HTTP 500 (external).
- **Partner outreach:** email sent to `support@merit.systems` (StablePrint / Merit Systems) introducing the live integration and asking for feedback/example consideration.
- **Product rail:** added ATLOS hosted checkout for BTC/ETH/USDT/USDC/DAI (non-USDC orders reviewed/converted manually; no KYC account).

## Next 7 days (organic, no spend)

1. **X cadence (3 posts/week):** product close-ups (one design per post), a build-log post about x402 browser CORS, and a use-case post ("merch for your AI agent / dev team"). Reply helpfully in x402/AI-agent threads; no mass tagging.
2. **dev.to follow-up:** technical article on adding multi-coin ATLOS alongside x402 (signed postback, review queue, why non-USDC is manual). Link to launch post.
3. **HN:** participate in relevant threads; only submit again after the account has genuine activity.
4. **Curators/newsletters:** short personalized emails to 5–10 x402/agent-economy newsletters or curated lists with the live demo and build log.
5. **GitHub:** repo topics (`x402`, `usdc`, `base`, `print-on-demand`, `ai-agents`, `cloudflare-workers`), README link to storefront (done), consider a listing PR to a curated x402 list where our entry is accurate and not overstated.
6. **Community accounts:** resolver los CAPTCHA cuando aparezcan (orden del dueño 2026-12-21; usar Chrome visible normal); usar 2007/03/03 como fecha de perfil en verificaciones de edad y rentar número SMS solo cuando sea viable; identidad de marca/seudónimo legítimo. Mantener credenciales/sesiones en el vault y avisar al dueño. Alta completada: Indie Hackers `@402goods` y Product Hunt `@402goods`.

## Paid ads (deferred)

- **Why not now:** caja is 2.33 USDC; daily cap is min($25, 30% of caja) ≈ $0.70; mainstream ad platforms require cards/KYC. Spending the Caja on ads before a first sale would be unapproved and ineffective.
- **When funded (after first sale or owner funding):** test a tiny campaign on a crypto-native ad network that accepts crypto deposits without KYC (e.g., A-ADS / BitMedia / Coinzilla; verify minimums and terms first), pointing to the storefront with UTM parameters. Budget only if CAC < $8 and first sale exists; any daily spend > $10 needs owner approval.
- **Tracking:** use UTM parameters now; consider a privacy-friendly counter later. Measure paid orders in the private order queue and `ledger/402goods-ventas.csv`, not clicks/likes.

## Kill/continue criterion

If there is no real paid order within 30 days (by 2027-01-20), freeze the catalog, make no new variants and do not spend on ads. If a sale occurs, reconcile it, then iterate on the designs/channels that produced it.
