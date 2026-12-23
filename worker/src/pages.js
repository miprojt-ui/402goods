// Browser-facing HTML pages for the 402 Goods API.
// Machine clients keep getting JSON; a browser (Accept: text/html) gets branded pages.

const COUNTRY_NAMES = {
  US: "United States", CA: "Canada", MX: "Mexico", GB: "United Kingdom", IE: "Ireland",
  DE: "Germany", FR: "France", ES: "Spain", IT: "Italy", NL: "Netherlands", BE: "Belgium",
  AT: "Austria", PT: "Portugal", SE: "Sweden", DK: "Denmark", NO: "Norway", FI: "Finland",
  PL: "Poland", CZ: "Czechia", AU: "Australia", NZ: "New Zealand", JP: "Japan", SG: "Singapore",
  BR: "Brazil", AR: "Argentina", CL: "Chile", CO: "Colombia", PE: "Peru", IN: "India",
  ZA: "South Africa", AE: "United Arab Emirates", CH: "Switzerland",
};

const STYLES = `
:root{--bg:#0b0e14;--panel:#121824;--panel-2:#171e2c;--line:#242c3d;--line-soft:#1a2130;--text:#f4f1e8;--muted:#9aa5b8;--dim:#6f7a8f;--lime:#c6ff4a;--lime-ink:#10160a;--radius:18px;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;--sans:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:var(--sans);color:var(--text);background:radial-gradient(1000px 500px at 80% -10%,rgba(198,255,74,.10),transparent 60%),radial-gradient(700px 400px at -10% 20%,rgba(86,120,255,.08),transparent 60%),var(--bg);line-height:1.55;-webkit-font-smoothing:antialiased}
a{color:var(--lime);text-decoration:none}
a:hover{text-decoration:underline}
img{max-width:100%;display:block}
code,pre{font-family:var(--mono)}
.wrap{width:min(1120px,calc(100% - 40px));margin:0 auto}
.site-header{position:sticky;top:0;z-index:30;background:rgba(11,14,20,.82);backdrop-filter:blur(14px);border-bottom:1px solid var(--line-soft)}
.header-inner{display:flex;align-items:center;justify-content:space-between;gap:24px;height:68px}
.logo{display:inline-flex;align-items:center;gap:8px;color:var(--text);font-family:var(--mono);font-weight:800;letter-spacing:.08em}
.logo:hover{text-decoration:none}
.logo-mark{background:var(--lime);color:var(--lime-ink);padding:3px 7px;border-radius:6px;font-size:.95rem;letter-spacing:.04em}
.logo-word{font-size:.95rem}
.logo-dot{width:8px;height:8px;border-radius:50%;background:var(--lime);box-shadow:0 0 18px rgba(198,255,74,.8)}
.nav{display:flex;gap:24px;font-size:.92rem}
.nav a{color:var(--muted)}
.nav a:hover{color:var(--text);text-decoration:none}
.nav a.on{color:var(--lime)}
.header-cta{font-size:.85rem;color:var(--text);border:1px solid var(--line);padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.03)}
.header-cta:hover{border-color:var(--lime);text-decoration:none}
.kicker{font-family:var(--mono);font-size:.76rem;letter-spacing:.16em;text-transform:uppercase;color:var(--lime);margin:0 0 16px;display:flex;align-items:center;gap:9px}
.pulse{width:8px;height:8px;border-radius:50%;background:var(--lime);box-shadow:0 0 0 4px rgba(198,255,74,.12);display:inline-block}
h1{font-size:clamp(2.2rem,5vw,4.2rem);line-height:1;letter-spacing:-.04em;margin:0 0 18px;font-weight:800}
h2{font-size:clamp(1.4rem,2.6vw,2rem);letter-spacing:-.02em;margin:0 0 12px}
h3{font-size:1.05rem;margin:0 0 8px}
.lead{font-size:1.15rem;color:var(--muted);max-width:660px;margin:0 0 26px}
.muted{color:var(--muted)}
.lime{color:var(--lime)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid var(--lime);background:var(--lime);color:var(--lime-ink);font-weight:700;font-size:.95rem;padding:12px 18px;border-radius:999px;cursor:pointer;text-decoration:none;font-family:inherit;transition:transform .15s ease,box-shadow .15s ease}
.btn:hover{text-decoration:none;transform:translateY(-1px);box-shadow:0 10px 30px rgba(198,255,74,.18)}
.btn.ghost{background:transparent;color:var(--text);border-color:var(--line)}
.btn.ghost:hover{border-color:var(--lime);color:var(--lime);box-shadow:none}
.btn.small{padding:8px 14px;font-size:.85rem}
.cta-row{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 34px}
.badges{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 22px}
.badge{font-family:var(--mono);font-size:.74rem;letter-spacing:.06em;text-transform:uppercase;border:1px solid var(--line);border-radius:999px;padding:6px 11px;color:var(--muted);background:rgba(255,255,255,.02)}
.badge.hot{border-color:rgba(198,255,74,.45);color:var(--lime)}
section{padding:34px 0}
.hero{padding:60px 0 24px}
.hero-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:42px;align-items:center}
.hero-grid>*{min-width:0}
.card{background:linear-gradient(180deg,var(--panel),var(--panel-2) 140%);border:1px solid var(--line);border-radius:var(--radius);padding:22px}
.grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}
.grid-2>*{min-width:0}
.grid-4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
.grid-4>*{min-width:0}
.panel-title{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
.poster-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.poster-tile{position:relative;display:block;min-width:0;border-radius:12px;overflow:hidden;border:1px solid var(--line);background:#0a0d12}
.poster-tile img{width:100%;height:auto;aspect-ratio:1/1;object-fit:cover;transition:transform .25s ease}
.poster-tile:hover img{transform:scale(1.03)}
.poster-tile span{position:absolute;left:8px;bottom:8px;font-family:var(--mono);font-size:.66rem;letter-spacing:.06em;text-transform:uppercase;background:rgba(11,14,20,.84);border:1px solid var(--line);border-radius:6px;padding:3px 7px;color:var(--text)}
.price-row{display:flex;align-items:baseline;justify-content:space-between;gap:16px;margin:16px 0 6px}
.price{font-size:1.9rem;font-weight:800;color:var(--lime);letter-spacing:-.02em;line-height:1}
.price small{font-size:.78rem;color:var(--muted);font-weight:500;letter-spacing:0}
.big-price{font-size:clamp(2.4rem,5vw,3.4rem);font-weight:800;color:var(--lime);letter-spacing:-.03em;line-height:1;margin:0 0 4px}
.merch-shot{border-radius:12px;border:1px solid var(--line);background:#0a0d12;width:100%;aspect-ratio:4/3;object-fit:cover}
.design-card{border:1px solid var(--line);border-radius:14px;background:var(--panel);overflow:hidden}
.design-card img{width:100%;aspect-ratio:1/1;object-fit:cover;background:#0a0d12}
.design-card .dc-body{padding:14px 16px 16px}
.design-card .dc-body p{margin:0;color:var(--muted);font-size:.86rem}
.table-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.endpoint-table{width:100%;border-collapse:collapse;font-size:.92rem}
.endpoint-table th{text-align:left;color:var(--dim);font-family:var(--mono);font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;font-weight:600;padding:8px 12px;border-bottom:1px solid var(--line)}
.endpoint-table td{padding:12px;border-bottom:1px solid var(--line-soft);vertical-align:top}
.endpoint-table tr:last-child td{border-bottom:0}
.endpoint-table code{color:var(--text);font-size:.84rem}
.endpoint-table .muted{font-size:.86rem}
.chip{display:inline-block;font-family:var(--mono);font-size:.68rem;font-weight:700;padding:3px 7px;border-radius:6px;letter-spacing:.04em;white-space:nowrap}
.chip.get{background:rgba(86,120,255,.16);color:#9db1ff;border:1px solid rgba(86,120,255,.3)}
.chip.post{background:rgba(198,255,74,.14);color:var(--lime);border:1px solid rgba(198,255,74,.35)}
.chip.neutral{background:rgba(255,255,255,.04);color:var(--muted);border:1px solid var(--line)}
pre.code{background:#080b10;border:1px solid var(--line);border-radius:14px;padding:16px;overflow:auto;font-size:.8rem;line-height:1.62;color:#dfe7d2;margin:0}
pre.code .c{color:#6f7a8f}
.codebox{position:relative}
.codebox pre.code{padding-right:70px}
.copy-btn{position:absolute;top:10px;right:10px;background:var(--panel-2);color:var(--muted);border:1px solid var(--line);border-radius:8px;font-family:var(--mono);font-size:.68rem;padding:5px 9px;cursor:pointer}
.copy-btn:hover{color:var(--lime);border-color:var(--lime)}
.steps{list-style:none;margin:0;padding:0;display:grid;gap:16px}
.steps li{display:flex;gap:12px;align-items:flex-start}
.step-n{flex:0 0 26px;height:26px;border-radius:50%;background:var(--lime);color:var(--lime-ink);font-family:var(--mono);font-size:.78rem;font-weight:800;display:flex;align-items:center;justify-content:center}
.steps strong{display:block;margin-bottom:2px}
.steps span{color:var(--muted);font-size:.92rem}
.panel-soft{background:rgba(255,255,255,.02);border:1px solid var(--line-soft);border-radius:14px;padding:16px}
.machine-links{display:flex;gap:10px;flex-wrap:wrap}
.pill-link{font-family:var(--mono);font-size:.79rem;border:1px solid var(--line);border-radius:999px;padding:8px 13px;color:var(--muted);background:rgba(255,255,255,.02)}
.pill-link:hover{color:var(--lime);border-color:var(--lime);text-decoration:none}
.form-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}
label.field{display:flex;flex-direction:column;gap:5px;min-width:0;font-family:var(--mono);font-size:.64rem;letter-spacing:.1em;text-transform:uppercase;color:var(--dim)}
select{appearance:none;width:100%;min-width:0;max-width:100%;background:#0c1018;border:1px solid var(--line);color:var(--text);border-radius:10px;padding:10px 12px;font:inherit;font-family:var(--sans);font-size:.9rem;text-transform:none;letter-spacing:0}
select:focus{outline:none;border-color:var(--lime)}
.quote-out{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 16px;margin-top:18px}
.quote-title{font-weight:700}
.quote-note{color:var(--muted);font-size:.86rem}
.quote-error{color:#ff9a8b;font-size:.9rem}
details.raw{margin-top:18px;border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:0 16px}
details.raw summary{cursor:pointer;padding:14px 0;font-family:var(--mono);font-size:.78rem;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
details.raw pre{background:#080b10;border:1px solid var(--line);border-radius:12px;padding:14px;overflow:auto;font-size:.76rem;margin:0 0 16px;max-height:420px}
.crumb{font-family:var(--mono);font-size:.74rem;letter-spacing:.06em;color:var(--dim);margin:26px 0 0}
.crumb a{color:var(--muted)}
.crumb a:hover{color:var(--lime)}
.answer{background:#080b10;border:1px solid var(--line);border-radius:12px;padding:14px;font-family:var(--mono);font-size:.78rem;white-space:pre-wrap;word-break:break-word;margin-top:12px;color:#dfe7d2;max-height:300px;overflow:auto;display:none}
.answer.show{display:block}
.ok{color:var(--lime)}
.err{color:#ff9a8b}
.checklist{list-style:none;padding:0;margin:0;display:grid;gap:10px}
.checklist li{display:flex;gap:10px;align-items:flex-start;color:var(--muted)}
.checklist li::before{content:"✓";color:var(--lime);font-weight:800;flex:0 0 auto}
.faq{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.site-footer{border-top:1px solid var(--line-soft);margin-top:44px;padding:28px 0 40px;color:var(--dim);font-size:.84rem}
.footer-inner{display:flex;flex-wrap:wrap;gap:14px 28px;align-items:center;justify-content:space-between}
.footer-links{display:flex;gap:18px;flex-wrap:wrap}
.footer-links a{color:var(--muted)}
.stat-row{display:flex;gap:28px;flex-wrap:wrap;margin:26px 0 4px;padding-top:22px;border-top:1px solid var(--line-soft)}
.stat span{display:block;font-family:var(--mono);font-size:.66rem;letter-spacing:.14em;text-transform:uppercase;color:var(--dim);margin-bottom:3px}
.stat strong{font-size:.95rem;font-weight:700}
.two-col{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px;align-items:start}
.two-col>*{min-width:0}
.codebox{min-width:0}
.resource-list{display:grid;gap:16px}
.resource-card .url{font-family:var(--mono);font-size:.82rem;color:var(--text);word-break:break-all}
.tag-row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
@media(max-width:900px){.hero-grid,.grid-2,.two-col{grid-template-columns:minmax(0,1fr)}.grid-4{grid-template-columns:repeat(2,minmax(0,1fr))}.form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.faq{grid-template-columns:1fr}.nav{display:none}.header-cta{display:none}}
@media(max-width:520px){.grid-4{grid-template-columns:minmax(0,1fr)}}
`;

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const usd = (n) => `$${Number(n).toFixed(2)}`;

function layout(ctx, { title, description, active, body }) {
  const { base, site } = ctx;
  const nav = [
    ["overview", `${base}/`, "Overview"],
    ["art", `${base}/api/art-pack`, "Art pack"],
    ["merch", `${base}/api/orders`, "Merch"],
    ["discovery", `${base}/.well-known/x402`, "Discovery"],
  ];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(site)}/assets/og.png">
<meta property="og:type" content="website">
<link rel="icon" href="${esc(site)}/assets/promo-square.png">
<style>${STYLES}</style>
</head>
<body>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="logo" href="${esc(site)}/" aria-label="402 Goods storefront"><span class="logo-mark">402</span><span class="logo-word">GOODS</span><span class="logo-dot"></span></a>
    <nav class="nav" aria-label="API pages">
      ${nav.map(([key, href, label]) => `<a href="${esc(href)}"${key === active ? ' class="on"' : ""}>${esc(label)}</a>`).join("\n      ")}
    </nav>
    <a class="header-cta" href="${esc(site)}/">Storefront ↗</a>
  </div>
</header>
${body}
<footer class="site-footer">
  <div class="wrap footer-inner">
    <div>402 Goods · x402 API on Base · USDC only · no account, no card, no KYC</div>
    <div class="footer-links">
      <a href="${esc(site)}/">Storefront</a>
      <a href="${esc(base)}/llms.txt">llms.txt</a>
      <a href="${esc(base)}/openapi.json">OpenAPI</a>
      <a href="${esc(base)}/.well-known/x402">x402 discovery</a>
      <a href="${esc(base)}/api/catalog">Catalog</a>
      <a href="${esc(base)}/health">Health</a>
    </div>
  </div>
</footer>
</body>
</html>`;
}

function posterItems(ctx) {
  return ctx.packItems.map((it) => ({
    ...it,
    label: it.title.replace(/\s+—\s+poster art$/i, ""),
    file: it.url.split("/").pop(),
  }));
}

function posterGrid(ctx, items, linked = true) {
  return `<div class="poster-grid">
        ${items
          .map((it) => {
            const img = `<img src="${esc(it.url)}" alt="${esc(it.label)} poster" width="3000" height="3000">`;
            const caption = `<span>${esc(it.label)}</span>`;
            return linked
              ? `        <a class="poster-tile" href="${esc(it.url)}" target="_blank" rel="noopener" title="Open full-resolution PNG (3000 × 3000)">${img}${caption}</a>`
              : `        <div class="poster-tile">${img}${caption}</div>`;
          })
          .join("\n")}
      </div>`;
}

const COPY_SCRIPT = `<script>
document.querySelectorAll(".copy-btn").forEach(function(btn){
  btn.addEventListener("click", function(){
    var sel = btn.getAttribute("data-copy");
    var el = document.getElementById(sel);
    if(!el) return;
    var text = el.innerText;
    var done = function(){ btn.textContent = "Copied"; setTimeout(function(){ btn.textContent = "Copy"; }, 1600); };
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(done).catch(function(){ fallback(text, done); }); }
    else fallback(text, done);
  });
});
function fallback(text, done){
  var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); } catch(e){}
  document.body.removeChild(ta); done();
}
</script>`;

// ---------- Overview / API hub ----------

export function renderHome(ctx) {
  const { base, site, catalog, packPriceUsd } = ctx;
  const items = posterItems(ctx);
  const teeShot = `${site}/assets/mockups/402-tee-black.png`;
  const hoodieShot = `${site}/assets/mockups/ship-it-hoodie-black.png`;
  const posterShot = `${site}/assets/mockups/pipeline-poster.png`;
  const body = `<main class="wrap">
  <section class="hero">
    <div class="hero-grid">
      <div>
        <p class="kicker"><span class="pulse"></span>X402 API · USDC ON BASE · LIVE</p>
        <h1>Two ways to buy <span class="lime">from an agent.</span></h1>
        <p class="lead">402 Goods is a live x402 API: a $1.00 instant digital art pack and print-on-demand merch with a live all-in quote. Pay in USDC on Base. No account, no card, no cart, no KYC.</p>
        <div class="cta-row">
          <a class="btn" href="${esc(base)}/api/art-pack">Get the $1 art pack →</a>
          <a class="btn ghost" href="${esc(base)}/api/orders">Quote physical merch</a>
        </div>
        <div class="badges">
          <span class="badge hot">x402 exact payments</span>
          <span class="badge">Base · eip155:8453</span>
          <span class="badge">No account</span>
          <span class="badge">No KYC</span>
        </div>
      </div>
      <div class="card">
        ${posterGrid(ctx, items, true)}
        <div class="price-row"><span class="muted">Digital art pack · 4 PNGs · 3000 × 3000</span><span class="price">${usd(packPriceUsd)}</span></div>
      </div>
    </div>
  </section>

  <section>
    <div class="grid-2">
      <article class="card">
        <p class="kicker" style="margin-bottom:10px">Instant download</p>
        <h2>Digital Art Pack</h2>
        <p class="muted" style="margin:0 0 14px">Four high-resolution poster PNGs (402, Ship It, Human In The Loop, Pipeline) with a personal-use license. Delivered as download links right after x402 settlement. Fits the common $1 per-payment client cap.</p>
        <div class="price-row"><span class="price">${usd(packPriceUsd)} <small>USDC on Base</small></span><span class="chip post">POST /api/art-pack</span></div>
        <p style="margin:14px 0 0"><a class="btn small" href="${esc(base)}/api/art-pack">Open the art pack page →</a></p>
      </article>
      <article class="card">
        <p class="kicker" style="margin-bottom:10px">Print-on-demand</p>
        <h2>Physical merch</h2>
        <div style="display:grid;grid-template-columns:1.2fr .8fr .8fr;gap:8px;margin:0 0 14px">
          <img class="merch-shot" src="${esc(teeShot)}" alt="402 Payment Required staple tee">
          <img class="merch-shot" src="${esc(hoodieShot)}" alt="Ship It heavyweight hoodie">
          <img class="merch-shot" src="${esc(posterShot)}" alt="Pipeline 24×24 poster">
        </div>
        <p class="muted" style="margin:0 0 14px">Tees, heavyweight hoodies and 24×24 posters in 4 designs. Prodigi prints and ships on demand to ${catalog.countries.length} countries. Live all-in quote: production + shipping included.</p>
        <div class="price-row"><span class="price">from $24.99 <small>USDC on Base</small></span><span class="chip post">POST /api/orders</span></div>
        <p style="margin:14px 0 0"><a class="btn small" href="${esc(base)}/api/orders">Open the merch page →</a></p>
      </article>
    </div>
  </section>

  <section>
    <div class="panel-title"><h2 style="margin:0">API endpoints</h2><span class="muted" style="font-size:.86rem">Free quotes &amp; validation · paid via x402</span></div>
    <div class="card table-scroll" style="padding:8px 14px">
      <table class="endpoint-table">
        <thead><tr><th>Method</th><th>Path</th><th>What it does</th><th></th></tr></thead>
        <tbody>
          <tr><td><span class="chip get">GET</span></td><td><code>/api/catalog</code></td><td class="muted">Designs, products, colors, sizes and supported countries.</td><td><a href="${esc(base)}/api/catalog">Open →</a></td></tr>
          <tr><td><span class="chip get">GET</span></td><td><code>/api/quote</code></td><td class="muted">Live all-in price for product + design + size + color + country.</td><td><a href="${esc(base)}/api/orders">Try it →</a></td></tr>
          <tr><td><span class="chip post">POST</span></td><td><code>/api/orders</code></td><td class="muted">Pay and place a physical order. First call returns HTTP 402 with the live price.</td><td><a href="${esc(base)}/api/orders">Docs →</a></td></tr>
          <tr><td><span class="chip post">POST</span></td><td><code>/api/art-pack</code></td><td class="muted">Pay ${usd(packPriceUsd)} and get four poster download links instantly.</td><td><a href="${esc(base)}/api/art-pack">Docs →</a></td></tr>
          <tr><td><span class="chip get">GET</span></td><td><code>/api/orders/{order_id}</code></td><td class="muted">Poll order status: paid, fulfilled or fulfillment_failed.</td><td></td></tr>
          <tr><td><span class="chip post">POST</span></td><td><code>/api/orders/validate</code></td><td class="muted">Free pre-flight check of the order body and shipping fields.</td><td></td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section>
    <h2>For agents &amp; developers</h2>
    <p class="muted" style="margin:0 0 16px">Machine-readable entry points. Start with <code style="color:var(--text)">llms.txt</code> for the full agent guide.</p>
    <div class="machine-links">
      <a class="pill-link" href="${esc(base)}/llms.txt">llms.txt</a>
      <a class="pill-link" href="${esc(base)}/openapi.json">openapi.json</a>
      <a class="pill-link" href="${esc(base)}/.well-known/x402">.well-known/x402</a>
      <a class="pill-link" href="${esc(base)}/api/catalog">/api/catalog</a>
      <a class="pill-link" href="${esc(base)}/health">/health</a>
    </div>
  </section>
</main>`;
  return layout(ctx, {
    title: "402 Goods API — x402 storefront for the agent economy",
    description: "Live x402 API: $1 digital art pack and print-on-demand merch with live all-in quotes. USDC on Base. No account, no KYC.",
    active: "overview",
    body,
  });
}

// ---------- /api/art-pack ----------

export function renderArtPack(ctx) {
  const { base, site, packPriceUsd, payTo, network } = ctx;
  const items = posterItems(ctx);
  const exampleReq = `curl -i -X POST '${base}/api/art-pack' \\
  -H 'content-type: application/json' \\
  -d '{"client_request_id":"my-order-001"}'`;
  const exampleRes = JSON.stringify(
    {
      ok: true,
      order_id: "ord_0123456789abcdef",
      status: "payment_verified",
      retail_price_usd: packPriceUsd,
      currency: "USD",
      downloads: items.map((it) => ({ id: it.id, title: it.title, url: it.url })),
      license: "Personal use only. Do not resell, redistribute, or use as a trademark.",
      poll: `${base}/api/orders/ord_0123456789abcdef`,
    },
    null,
    2,
  );
  const body = `<main class="wrap">
  <p class="crumb"><a href="${esc(base)}/">API</a> / <span style="color:var(--text)">Digital Art Pack</span></p>

  <section class="hero" style="padding-top:26px">
    <div class="hero-grid">
      <div>
        <p class="kicker"><span class="pulse"></span>Instant download · x402 · ${usd(packPriceUsd)}</p>
        <h1>402 Goods <span class="lime">Digital Art Pack</span></h1>
        <p class="lead">Four original 402 Goods poster prints, delivered as high-resolution PNG downloads the moment your $1.00 USDC payment settles on Base. No shipping, no account, no KYC.</p>
        <p class="big-price">${usd(packPriceUsd)} <span style="font-size:.9rem;color:var(--muted);font-weight:600;letter-spacing:0">USDC on Base</span></p>
        <div class="badges" style="margin-top:16px">
          <span class="badge hot">4 PNGs · 3000 × 3000 px</span>
          <span class="badge">Instant delivery</span>
          <span class="badge">Personal-use license</span>
          <span class="badge">Fits the $1 client cap</span>
        </div>
        <div class="cta-row" style="margin-bottom:0">
          <button class="btn" id="try-btn" type="button">Test the live endpoint →</button>
          <a class="btn ghost" href="#how">How to buy</a>
          <a class="btn ghost" href="${esc(site)}/">Storefront ↗</a>
        </div>
      </div>
      <div class="card">
        ${posterGrid(ctx, items, true)}
        <p class="muted" style="font-size:.8rem;margin:12px 0 0">Click any poster to open the full 3000 × 3000 PNG. These are the exact files included in the pack.</p>
      </div>
    </div>
  </section>

  <section>
    <h2>What's inside</h2>
    <div class="grid-4">
      ${items
        .map(
          (it, i) => `<article class="card" style="padding:14px">
        <a href="${esc(it.url)}" target="_blank" rel="noopener"><img src="${esc(it.url)}" alt="${esc(it.label)} poster" style="border-radius:10px;aspect-ratio:1/1;object-fit:cover;border:1px solid var(--line)"></a>
        <h3 style="margin:12px 0 4px">${esc(it.label)}</h3>
        <p class="muted" style="font-size:.82rem;margin:0">PNG · 3000 × 3000 px<br><code style="font-size:.74rem">${esc(it.file)}</code></p>
      </article>`,
        )
        .join("\n")}
    </div>
  </section>

  <section id="how">
    <div class="two-col">
      <div>
        <h2>How to buy</h2>
        <ol class="steps">
          <li><span class="step-n">1</span><div><strong>POST /api/art-pack</strong><span>Send a JSON body with a unique <code>client_request_id</code>. The first call answers HTTP 402 with the $1.00 USDC payment requirements in the <code>PAYMENT-REQUIRED</code> header.</span></div></li>
          <li><span class="step-n">2</span><div><strong>Let your x402 client pay</strong><span>Any x402-compatible client signs the exact payment: 1.00 USDC on Base to the 402 Goods address, then retries the request automatically.</span></div></li>
          <li><span class="step-n">3</span><div><strong>Receive the download links</strong><span>The paid response returns <code>downloads</code> with the four poster PNG URLs plus the license and an order status URL.</span></div></li>
        </ol>
        <div class="panel-soft" style="margin-top:18px">
          <p style="margin:0 0 6px"><strong>Works with the common $1.00 x402 client cap.</strong></p>
          <p class="muted" style="margin:0;font-size:.9rem">Physical merch costs more than $1, so agents with a default $1 per-payment limit can make their first purchase right here. Need the full agent guide? <a href="${esc(base)}/llms.txt">Read llms.txt</a>.</p>
        </div>
        <div class="panel-soft" style="margin-top:14px">
          <p style="margin:0 0 4px" class="muted" style="font-size:.78rem">Payment details</p>
          <p style="margin:0;font-size:.86rem;word-break:break-all"><span class="muted">Network</span> <code>${esc(network)}</code> (Base) · <span class="muted">Asset</span> USDC <code>0x8335…2913</code><br><span class="muted">Pay to</span> <code>${esc(payTo)}</code></p>
        </div>
      </div>
      <div>
        <div class="codebox" style="margin-bottom:14px">
          <button class="copy-btn" type="button" data-copy="req-code">Copy</button>
          <pre class="code" id="req-code"><span class="c"># 1) Unpaid request → HTTP 402 with payment requirements</span>
${esc(exampleReq)}</pre>
        </div>
        <div class="codebox">
          <button class="copy-btn" type="button" data-copy="res-code">Copy</button>
          <pre class="code" id="res-code"><span class="c">// 2) After x402 settlement → HTTP 200</span>
${esc(exampleRes)}</pre>
        </div>
      </div>
    </div>
  </section>

  <section>
    <div class="card">
      <div class="panel-title" style="margin-bottom:4px"><h2 style="margin:0">Live endpoint check</h2><span class="badge hot">No wallet needed</span></div>
      <p class="muted" style="margin:0 0 14px">Send a real unpaid <code>POST /api/art-pack</code> from this page. A correct endpoint answers <strong style="color:var(--text)">HTTP 402 Payment Required</strong> and lists the $1.00 USDC requirement. Nothing is charged and no order is created.</p>
      <div class="answer" id="try-out"></div>
    </div>
  </section>

  <section>
    <div class="faq">
      <div class="panel-soft"><h3>Personal-use license</h3><p class="muted" style="margin:0;font-size:.9rem">Use the prints for personal projects, walls, profile art or gifts. Do not resell, redistribute the files or use the designs as a trademark. Designs remain property of 402 Goods.</p></div>
      <div class="panel-soft"><h3>Instant, no shipping</h3><p class="muted" style="margin:0;font-size:.9rem">This is a digital product: there is no physical shipment, no supplier delay and no address needed. The four download links are in the paid response right after settlement.</p></div>
      <div class="panel-soft"><h3>Questions or issues</h3><p class="muted" style="margin:0;font-size:.9rem">Write to <a href="mailto:${esc(ctx.contactEmail)}">${esc(ctx.contactEmail)}</a> with your order id. Include the <code>client_request_id</code> you used so we can locate the payment.</p></div>
    </div>
  </section>
</main>
${COPY_SCRIPT}
<script>
(function(){
  var btn = document.getElementById("try-btn");
  var out = document.getElementById("try-out");
  btn.addEventListener("click", function(){
    out.classList.add("show");
    out.textContent = "POST ${base}/api/art-pack ...";
    var id = "browser-demo-" + Date.now() + "-" + Math.random().toString(16).slice(2, 8);
    fetch("/api/art-pack", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ client_request_id: id }) })
      .then(function(res){
        var lines = [];
        var ok = res.status === 402;
        lines.push((ok ? "✓ " : "✗ ") + "HTTP " + res.status + " " + res.statusText + (ok ? " — expected: the endpoint is live and asks for payment" : " — unexpected"));
        lines.push("content-type: " + (res.headers.get("content-type") || "(none)"));
        lines.push("x-order-id: " + (res.headers.get("x-order-id") || "(none — no order exists until payment)"));
        var raw = res.headers.get("payment-required") || res.headers.get("PAYMENT-REQUIRED");
        lines.push("payment-required header: " + (raw ? "present (" + raw.length + " chars)" : "not exposed"));
        if (raw) {
          var decoded = null;
          try { decoded = JSON.parse(raw); } catch (e) {
            try { decoded = JSON.parse(atob(raw)); } catch (e2) { decoded = null; }
          }
          if (decoded) {
            var accepts = decoded.accepts || [];
            accepts.forEach(function(a){
              var amt = a.amount ? ("amount " + a.amount + " = $" + (Number(a.amount) / 1e6).toFixed(2) + " USDC") : "amount dynamic";
              lines.push("  accepts: scheme=" + a.scheme + " network=" + a.network + " " + amt + " payTo=" + a.payTo);
            });
          } else {
            lines.push("  (header is not plain JSON here; x402 clients parse it natively)");
          }
        }
        return res.text().then(function(t){ if (t) lines.push(""); if (t) lines.push("body: " + t.slice(0, 500)); out.textContent = lines.join("\\n"); });
      })
      .catch(function(err){ out.textContent = "Request failed: " + err.message; });
  });
})();
</script>`;
  return layout(ctx, {
    title: "402 Goods Digital Art Pack — $1.00 via x402",
    description: "Four high-resolution 402 Goods poster PNGs for $1.00 USDC on Base via x402. Instant download, personal-use license, no account, no KYC.",
    active: "art",
    body,
  });
}

// ---------- /api/orders ----------

export function renderOrders(ctx) {
  const { base, site, catalog, payTo } = ctx;
  const products = catalog.products;
  const designs = catalog.designs;
  const activeProduct = products.find((p) => p.id === "tee") || products[0];
  const activeColor = activeProduct.colors[0].id;
  const activeSize = (activeProduct.sizes.find((s) => s.id === "m") || activeProduct.sizes[0]).id;
  const activeCountry = "US";
  const clientCatalog = {};
  for (const p of products) clientCatalog[p.id] = { colors: p.colors.map((c) => ({ id: c.id, name: c.name })), sizes: p.sizes.map((s) => ({ id: s.id, label: s.label })) };
  const clientCatalogJson = JSON.stringify(clientCatalog).replace(/</g, "\\u003c");
  const orderBody = JSON.stringify(
    {
      client_request_id: "my-order-001",
      buyer: { email: "buyer@example.com", first_name: "Ada", last_name: "Lovelace", phone_number: "+15550101000" },
      shipping: { street_address: "1 Main St", address_locality: "Austin", address_region: "TX", postal_code: "78701", address_country: "US" },
    },
    null,
    2,
  );
  const curlOrder = `curl -i -X POST '${base}/api/orders?product=tee&design=402&size=m&color=black&country=US' \\
  -H 'content-type: application/json' \\
  -d '${orderBody.replace(/\n\s*/g, " ")}'`;
  const body = `<main class="wrap">
  <p class="crumb"><a href="${esc(base)}/">API</a> / <span style="color:var(--text)">Physical merch</span></p>

  <section class="hero" style="padding-top:26px">
    <p class="kicker"><span class="pulse"></span>Print-on-demand · Prodigi network · USDC on Base</p>
    <h1>Merch orders <span class="lime">API</span></h1>
    <p class="lead">Original 402 Goods prints on staple tees, heavyweight hoodies and 24×24 posters. Get a live all-in price for your destination, pay in USDC on Base via x402, and Prodigi prints and ships the order on demand.</p>
    <div class="badges">
      <span class="badge hot">4 designs</span>
      <span class="badge">3 formats</span>
      <span class="badge">${catalog.countries.length} countries</span>
      <span class="badge">All-in price: production + shipping</span>
      <span class="badge">No account · no KYC</span>
    </div>
  </section>

  <section style="padding-top:12px">
    <h2>The drop</h2>
    <div class="grid-4">
      ${designs
        .map(
          (d) => `<article class="design-card">
        <img src="${esc(site)}/${esc(d.mockups["tee-black"])}" alt="${esc(d.name)} staple tee mockup" loading="lazy">
        <div class="dc-body"><h3>${esc(d.name)}</h3><p>${esc(d.tagline)}</p></div>
      </article>`,
        )
        .join("\n")}
    </div>
    <p class="muted" style="margin:14px 0 0;font-size:.88rem">Also available as hoodies (black / arctic white) and 24×24 posters. <a href="${esc(site)}/#shop">See all mockups on the storefront ↗</a></p>
  </section>

  <section>
    <div class="card">
      <div class="panel-title" style="margin-bottom:6px"><h2 style="margin:0">Live all-in quote</h2><span class="badge">GET /api/quote</span></div>
      <p class="muted" style="margin:0 0 16px">Pick a configuration to call the live quote endpoint. Every price includes production, shipping and any regional reserve for your destination — no surprises at checkout.</p>
      <div class="form-grid">
        <label class="field">Product
          <select id="q-product">${products.map((p) => `<option value="${esc(p.id)}"${p.id === activeProduct.id ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select>
        </label>
        <label class="field">Design
          <select id="q-design">${designs.map((d) => `<option value="${esc(d.id)}"${d.id === "402" ? " selected" : ""}>${esc(d.name)}</option>`).join("")}</select>
        </label>
        <label class="field">Size
          <select id="q-size">${activeProduct.sizes.map((s) => `<option value="${esc(s.id)}"${s.id === activeSize ? " selected" : ""}>${esc(s.label)}</option>`).join("")}</select>
        </label>
        <label class="field">Color
          <select id="q-color">${activeProduct.colors.map((c) => `<option value="${esc(c.id)}"${c.id === activeColor ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
        </label>
        <label class="field">Ship to
          <select id="q-country">${catalog.countries.map((cc) => `<option value="${esc(cc)}"${cc === activeCountry ? " selected" : ""}>${esc(COUNTRY_NAMES[cc] || cc)}</option>`).join("")}</select>
        </label>
      </div>
      <div class="quote-out">
        <span class="big-price" id="q-price">…</span>
        <span class="quote-title" id="q-title"></span>
        <span class="quote-note" id="q-note"></span>
      </div>
      <p class="quote-error" id="q-error" style="display:none"></p>
      <p class="muted" style="margin:16px 0 0;font-size:.84rem;overflow-wrap:anywhere" id="q-url"></p>
    </div>
  </section>

  <section>
    <div class="two-col">
      <div>
        <h2>Order via x402</h2>
        <ol class="steps">
          <li><span class="step-n">1</span><div><strong>Quote &amp; validate (free)</strong><span>Call <code>GET /api/quote</code> and <code>POST /api/orders/validate</code> with the exact same query parameters and buyer/shipping body.</span></div></li>
          <li><span class="step-n">2</span><div><strong>POST /api/orders (paid)</strong><span>The first unpaid call returns HTTP 402 with the live all-in amount in USDC on Base. An x402 client signs and retries automatically.</span></div></li>
          <li><span class="step-n">3</span><div><strong>Prodigi prints &amp; ships</strong><span>After settlement the order is recorded for fulfillment. Poll <code>GET /api/orders/{order_id}</code> for status: <code>paid</code>, <code>fulfilled</code> or <code>fulfillment_failed</code>.</span></div></li>
        </ol>
        <div class="panel-soft" style="margin-top:18px">
          <p style="margin:0 0 6px"><strong>Raise your x402 client cap to at least $70.</strong></p>
          <p class="muted" style="margin:0;font-size:.9rem">Many x402 clients default to a $1.00 per-payment cap; merch orders cost more. For an instant $1.00 purchase under that cap, use the <a href="${esc(base)}/api/art-pack">Digital Art Pack</a>.</p>
        </div>
        <div class="panel-soft" style="margin-top:14px">
          <p style="margin:0 0 6px"><strong>Paying with another coin?</strong></p>
          <p class="muted" style="margin:0;font-size:.9rem">ATLOS hosted checkout supports BTC, ETH, USDT, DAI and more: <code>POST /api/atlos/order</code> with the same body and query params. Full fields and rules are in <a href="${esc(base)}/llms.txt">llms.txt</a>.</p>
        </div>
      </div>
      <div>
        <div class="codebox">
          <button class="copy-btn" type="button" data-copy="order-code">Copy</button>
          <pre class="code" id="order-code"><span class="c"># Free quote used by the widget above</span>
curl -s '${base}/api/quote?product=tee&amp;design=402&amp;size=m&amp;color=black&amp;country=US'

<span class="c"># Paid order (x402). Pay to ${payTo}</span>
${esc(curlOrder)}</pre>
        </div>
        <div class="panel-soft" style="margin-top:14px">
          <p style="margin:0 0 4px" class="muted" style="font-size:.78rem;font-family:var(--mono);letter-spacing:.08em;text-transform:uppercase">Query parameters</p>
          <p style="margin:0;font-size:.88rem"><code>product</code> ${products.map((p) => p.id).join(" · ")}<br><code>design</code> ${designs.map((d) => d.id).join(" · ")}<br><code>size</code> s · m · l · xl · 2xl (or <code>one</code> for posters)<br><code>color</code> black · white · arctic white · default<br><code>country</code> ISO-2 (${catalog.countries.slice(0, 8).join(", ")}, …)</p>
        </div>
      </div>
    </div>
  </section>
</main>
${COPY_SCRIPT}
<script>
(function(){
  var CATALOG = ${clientCatalogJson};
  var product = document.getElementById("q-product");
  var design = document.getElementById("q-design");
  var size = document.getElementById("q-size");
  var color = document.getElementById("q-color");
  var country = document.getElementById("q-country");
  var priceEl = document.getElementById("q-price");
  var titleEl = document.getElementById("q-title");
  var noteEl = document.getElementById("q-note");
  var errEl = document.getElementById("q-error");
  var urlEl = document.getElementById("q-url");
  var seq = 0;

  function fillSelect(sel, opts){
    var prev = sel.value;
    sel.innerHTML = "";
    opts.forEach(function(o){
      var el = document.createElement("option");
      el.value = o.id; el.textContent = o.label;
      sel.appendChild(el);
    });
    if (opts.some(function(o){ return o.id === prev; })) sel.value = prev;
  }

  function syncProduct(){
    var p = CATALOG[product.value];
    fillSelect(size, p.sizes.map(function(s){ return { id: s.id, label: s.label }; }));
    fillSelect(color, p.colors.map(function(c){ return { id: c.id, label: c.name }; }));
    refresh();
  }

  function refresh(){
    var params = new URLSearchParams({
      product: product.value, design: design.value, size: size.value, color: color.value, country: country.value
    });
    var url = "/api/quote?" + params.toString();
    urlEl.textContent = "GET " + window.location.origin + url;
    var my = ++seq;
    priceEl.textContent = "…";
    errEl.style.display = "none";
    fetch(url)
      .then(function(r){ return r.json().then(function(j){ return { ok: r.ok, status: r.status, body: j }; }); })
      .then(function(res){
        if (my !== seq) return;
        var j = res.body || {};
        if (res.ok && j.sellable && typeof j.retail_price_usd === "number") {
          priceEl.textContent = "$" + j.retail_price_usd.toFixed(2);
          titleEl.textContent = j.title || "";
          noteEl.textContent = "USD · all-in · " + (j.country || country.value) + " · size " + (j.size_label || size.value);
        } else {
          priceEl.textContent = "—";
          titleEl.textContent = "";
          noteEl.textContent = "";
          errEl.textContent = "Not sellable for this combination" + (j.message ? ": " + j.message : (j.error ? " (" + j.error + ")" : "")) + ". Try another product, size or destination.";
          errEl.style.display = "block";
        }
      })
      .catch(function(err){
        if (my !== seq) return;
        priceEl.textContent = "—";
        errEl.textContent = "Quote request failed: " + err.message;
        errEl.style.display = "block";
      });
  }

  product.addEventListener("change", syncProduct);
  [design, size, color, country].forEach(function(el){ el.addEventListener("change", refresh); });
  refresh();
})();
</script>`;
  return layout(ctx, {
    title: "402 Goods Merch Orders API — print-on-demand, USDC on Base",
    description: "Order print-on-demand 402 Goods merch through x402: live all-in quote, USDC on Base, Prodigi fulfillment. Tees, hoodies and 24×24 posters.",
    active: "merch",
    body,
  });
}

// ---------- /api/catalog ----------

export function renderCatalog(ctx) {
  const { base, site, catalog } = ctx;
  const raw = JSON.stringify(catalog, null, 2);
  const body = `<main class="wrap">
  <p class="crumb"><a href="${esc(base)}/">API</a> / <span style="color:var(--text)">Catalog</span></p>
  <section class="hero" style="padding-top:26px;padding-bottom:8px">
    <p class="kicker"><span class="pulse"></span>GET /api/catalog · JSON for agents</p>
    <h1>Catalog</h1>
    <p class="lead">Designs, products, colors, sizes and supported destinations for 402 Goods. API clients receive this same catalog as JSON; this page is the human view.</p>
  </section>

  <section style="padding-top:16px">
    <h2>Designs</h2>
    <div class="grid-4">
      ${catalog.designs
        .map(
          (d) => `<article class="design-card">
        <a href="${esc(site)}/${esc(d.mockups.poster)}" target="_blank" rel="noopener"><img src="${esc(site)}/${esc(d.mockups.poster)}" alt="${esc(d.name)} poster mockup" loading="lazy"></a>
        <div class="dc-body"><h3>${esc(d.name)}</h3><p style="margin-bottom:6px"><code style="font-size:.76rem">design=${esc(d.id)}</code></p><p>${esc(d.tagline)}</p></div>
      </article>`,
        )
        .join("\n")}
    </div>
  </section>

  <section>
    <h2>Products</h2>
    <div class="grid-2">
      ${catalog.products
        .map(
          (p) => `<article class="card">
        <div class="panel-title" style="margin-bottom:8px"><h3 style="margin:0">${esc(p.name)}</h3><span class="chip neutral">product=${esc(p.id)}</span></div>
        <p class="muted" style="margin:0 0 8px">${esc(p.subtitle)}</p>
        <p class="muted" style="margin:0 0 8px;font-size:.88rem"><strong style="color:var(--text)">Colors:</strong> ${p.colors.map((c) => esc(c.name) + " (" + esc(c.id) + ")").join(" · ")}<br><strong style="color:var(--text)">Sizes:</strong> ${p.sizes.map((s) => esc(s.label) + " (" + esc(s.id) + ")").join(" · ")}</p>
        <p style="margin:0"><a href="${esc(base)}/api/orders">Quote this product →</a></p>
      </article>`,
        )
        .join("\n")}
    </div>
  </section>

  <section>
    <h2>Destinations</h2>
    <p class="muted" style="margin:0 0 12px">${catalog.countries.length} supported shipping countries: ${catalog.countries.map((c) => esc(COUNTRY_NAMES[c] || c)).join(" · ")}.</p>
    <p class="muted" style="margin:0">Fulfillment: ${esc(catalog.fulfillment)}</p>
    <details class="raw"><summary>Raw JSON (what agents receive)</summary><pre>${esc(raw)}</pre></details>
  </section>
</main>`;
  return layout(ctx, {
    title: "402 Goods Catalog — designs, products and destinations",
    description: "Human view of the 402 Goods API catalog: designs, products, colors, sizes and supported countries.",
    active: "overview",
    body,
  });
}

// ---------- /.well-known/x402 ----------

export function renderDiscovery(ctx, manifest) {
  const { base, payTo, network } = ctx;
  const resources = manifest.resources || [];
  const raw = JSON.stringify(manifest, null, 2);
  const cards = resources
    .map((r) => {
      const path = r.url.replace(base, "") || "/";
      const accepts = (r.accepts || [])
        .map((a) => {
          const amount = a.amount ? `amount ${esc(a.amount)} ($` + (Number(a.amount) / 1e6).toFixed(2) + ")" : "dynamic price (live quote)";
          return `<span class="badge">${esc(a.scheme)} · ${esc(a.network)} · USDC · ${amount}</span>`;
        })
        .join(" ");
      return `<article class="card resource-card">
        <div class="panel-title" style="margin-bottom:6px"><div><span class="chip post">${esc(r.method || "POST")}</span> <span class="url">${esc(path)}</span></div><a class="btn small ghost" href="${esc(base)}${esc(path === "/api/art-pack" ? "/api/art-pack" : "/api/orders")}">Open page →</a></div>
        <p class="muted" style="margin:0;font-size:.92rem">${esc(r.description)}</p>
        <p class="muted" style="margin:10px 0 0;font-size:.8rem;word-break:break-all"><span style="font-family:var(--mono);letter-spacing:.08em;text-transform:uppercase;font-size:.66rem">Resource URL</span><br>${esc(r.url)}</p>
        <div class="tag-row">${accepts}</div>
      </article>`;
    })
    .join("\n");
  const body = `<main class="wrap">
  <p class="crumb"><a href="${esc(base)}/">API</a> / <span style="color:var(--text)">.well-known/x402</span></p>
  <section class="hero" style="padding-top:26px;padding-bottom:10px">
    <p class="kicker"><span class="pulse"></span>x402 discovery manifest · version ${esc(manifest.x402Version)}</p>
    <h1>x402 discovery</h1>
    <p class="lead">402 Goods publishes two payable resources here: physical merch orders with a live all-in quote, and a $1.00 instant digital art pack. ${resources.length} resources · settled in USDC on Base.</p>
    <div class="badges" style="margin-bottom:6px">
      <span class="badge hot">${resources.length} resources</span>
      <span class="badge">Base · ${esc(network)}</span>
      <span class="badge">USDC only</span>
    </div>
    <div class="stat-row">
      <div class="stat"><span>Resource</span><strong>POST /api/orders</strong></div>
      <div class="stat"><span>Resource</span><strong>POST /api/art-pack</strong></div>
      <div class="stat"><span>Pay to</span><strong style="font-family:var(--mono);font-size:.8rem">${esc(payTo.slice(0, 10))}…${esc(payTo.slice(-6))}</strong></div>
      <div class="stat"><span>Protocol</span><strong>x402 exact</strong></div>
    </div>
  </section>

  <section>
    <div class="resource-list">
      ${cards}
    </div>
    <p class="muted" style="margin:16px 0 0;font-size:.86rem">This page is the human view served to browsers. x402 clients that request JSON (or use curl) receive the raw manifest at the same URL: <code>${esc(base)}/.well-known/x402</code>. Start with <a href="${esc(base)}/llms.txt">llms.txt</a> for the full agent guide.</p>
    <details class="raw"><summary>Raw manifest (JSON)</summary><pre>${esc(raw)}</pre></details>
  </section>
</main>`;
  return layout(ctx, {
    title: "402 Goods — x402 discovery manifest",
    description: "x402 discovery for 402 Goods: two payable resources, USDC on Base. Physical merch orders and a $1.00 instant digital art pack.",
    active: "discovery",
    body,
  });
}
