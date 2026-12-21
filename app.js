(() => {
  "use strict";

  const API_BASE = (window.MERCH_API_BASE || "https://merch402-api.x402-crypto-price.workers.dev").replace(/\/$/, "");
  const COUNTRY_NAMES = {
    US: "United States", CA: "Canada", MX: "Mexico", GB: "United Kingdom", IE: "Ireland",
    DE: "Germany", FR: "France", ES: "Spain", IT: "Italy", NL: "Netherlands", BE: "Belgium",
    AT: "Austria", PT: "Portugal", SE: "Sweden", DK: "Denmark", NO: "Norway", FI: "Finland",
    PL: "Poland", CZ: "Czechia", AU: "Australia", NZ: "New Zealand", JP: "Japan", SG: "Singapore",
    BR: "Brazil", AR: "Argentina", CL: "Chile", CO: "Colombia", PE: "Peru", IN: "India",
    ZA: "South Africa", AE: "United Arab Emirates", CH: "Switzerland",
  };
  const REASON_TEXT = {
    shipping_cost_too_high_for_product: "Shipping this format to that destination is too expensive right now. Try a tee or hoodie, or another country.",
    not_available_for_destination: "This product is not available for that destination. Try another product.",
    not_sellable_for_destination: "Not available for that destination.",
    supplier_quote_unreachable: "The print partner did not answer. Try again in a moment.",
    supplier_quote_failed: "Could not quote that combination. Try another size or color.",
  };
  const PAY_ERROR_TEXT = {
    invalid_exact_evm_insufficient_balance: "Insufficient USDC balance on Base for this order. Add USDC on Base to your wallet and try again — nothing was charged.",
    invalid_exact_evm_signature: "The payment network rejected the wallet signature. Smart-wallet / EIP-7702 accounts may need a compatible x402 signer — nothing was charged.",
    invalid_exact_evm_authorization_valid_before_expired: "The payment request expired before it was confirmed. Please try again.",
    invalid_exact_evm_authorization_value_mismatch: "The quoted price changed. Please try again.",
    duplicate_client_request_id: "This order reference was already used. Please try again.",
  };
  function friendlyPayError(code, fallback) {
    if (code && PAY_ERROR_TEXT[code]) return PAY_ERROR_TEXT[code];
    return fallback || code || "Payment failed. Nothing was charged.";
  }

  let catalog = null;
  const state = {
    design: null,
    product: "tee",
    color: "black",
    size: "m",
    country: "US",
    quote: null,
    quoteSeq: 0,
    busy: false,
  };
  const $ = (sel) => document.querySelector(sel);
  const els = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function detectCountry(countries) {
    const langs = navigator.languages || [navigator.language || ""];
    for (const lang of langs) {
      const m = /[-_]([A-Za-z]{2})$/.exec(String(lang));
      if (m) {
        const cc = m[1].toUpperCase();
        if (countries.includes(cc)) return cc;
      }
    }
    return "US";
  }

  function countryName(cc) {
    return COUNTRY_NAMES[cc] ? `${COUNTRY_NAMES[cc]} (${cc})` : cc;
  }

  function money(n) {
    return `$${Number(n).toFixed(2)}`;
  }

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v !== false && v != null) node.setAttribute(k, v === true ? "" : String(v));
    }
    for (const child of children) {
      if (child == null) continue;
      node.append(child.nodeType ? child : document.createTextNode(String(child)));
    }
    return node;
  }

  function productById(id) {
    return catalog.products.find((p) => p.id === id);
  }

  function designById(id) {
    return catalog.designs.find((d) => d.id === id);
  }

  function colorObj(product, colorId) {
    return product.colors.find((c) => c.id === colorId) || product.colors[0];
  }

  function mockupPath(designId, productId, colorId) {
    const product = productById(productId);
    if (productId === "poster") return `assets/mockups/${designId}-poster.png`;
    const c = colorObj(product, colorId);
    return `assets/mockups/${designId}-${productId}-${c.mockup}.png`;
  }

  function quoteQuery(overrides = {}) {
    const p = { product: state.product, design: state.design, size: state.size, color: state.color, country: state.country, ...overrides };
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(p)) q.set(k, v);
    return q.toString();
  }

  async function fetchJson(url, options) {
    const res = await fetch(url, options);
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch (_) { body = { raw: text.slice(0, 300) }; }
    return { ok: res.ok, status: res.status, body };
  }

  // ---------- cards ----------

  function renderCards() {
    const grid = $("#design-grid");
    grid.textContent = "";
    for (const d of catalog.designs) {
      const price = el("div", { class: "card-price", "data-price-for": d.id }, el("span", { text: "Live price" }), el("small", { text: "quoted for your destination" }));
      const card = el("article", { class: "design-card" },
        el("div", { class: "card-media" },
          el("img", { src: `assets/mockups/${d.id}-tee-black.png`, alt: `${d.name} printed on a black tee`, loading: "lazy", width: "900", height: "1050" }),
          el("span", { class: "card-badge", text: "DROP 001" }),
        ),
        el("div", { class: "card-body" },
          el("h3", { text: d.name }),
          el("p", { class: "card-tagline", text: d.tagline }),
          el("p", { class: "card-desc", text: d.description }),
          el("div", { class: "card-meta" }, el("span", { class: "pill", text: "Tee" }), el("span", { class: "pill", text: "Hoodie" }), el("span", { class: "pill", text: "Poster" })),
          el("div", { class: "card-foot" },
            price,
            el("button", { class: "card-btn", type: "button", text: "Configure →", onClick: () => openModal(d.id) }),
          ),
        ),
      );
      grid.append(card);
    }
    // Fetch one reference tee quote per design for the detected country.
    catalog.designs.forEach(async (d) => {
      const r = await fetchJson(`${API_BASE}/api/quote?${quoteQuery({ product: "tee", design: d.id, size: "m", color: "black" })}`).catch(() => null);
      const holder = document.querySelector(`[data-price-for="${d.id}"]`);
      if (!holder) return;
      if (r?.ok && r.body?.sellable) {
        holder.textContent = "";
        holder.append(el("span", { text: `Tee ${money(r.body.retail_price_usd)}` }), el("small", { text: `${r.body.country} · live quote at checkout` }));
      }
    });
  }

  // ---------- modal ----------

  function populateCountries() {
    const sel = $("#modal-country");
    sel.textContent = "";
    for (const cc of catalog.countries) sel.append(el("option", { value: cc, text: countryName(cc) }));
    sel.value = state.country;
  }

  function buildDesignPicker() {
    const holder = $("#modal-design-picker");
    holder.textContent = "";
    for (const d of catalog.designs) {
      const btn = el("button", { type: "button", "data-design": d.id, title: d.name, onClick: () => { state.design = d.id; renderModal(); updateQuote(); } },
        el("img", { src: `assets/mockups/${d.id}-tee-black.png`, alt: d.name }),
        el("span", { text: d.name }),
      );
      holder.append(btn);
    }
  }

  function renderModal() {
    const design = designById(state.design);
    const product = productById(state.product);
    if (product.id === "poster") {
      state.color = "default";
      state.size = "one";
    } else {
      if (!product.colors.some((c) => c.id === state.color)) state.color = product.colors[0].id;
      if (!product.sizes.some((s) => s.id === state.size)) state.size = "m";
    }
    $("#modal-title").textContent = design.name;
    $("#modal-tagline").textContent = design.tagline;
    $("#modal-mockup").src = mockupPath(state.design, state.product, state.color);
    $("#modal-mockup").alt = `${design.name} — ${product.name}`;
    document.querySelectorAll("#modal-products button").forEach((b) => b.classList.toggle("active", b.dataset.product === state.product));
    document.querySelectorAll("#modal-design-picker button").forEach((b) => b.classList.toggle("active", b.dataset.design === state.design));

    // colors
    const colorGroup = $("#color-group");
    const colorsEl = $("#modal-colors");
    colorsEl.textContent = "";
    if (state.product === "poster") {
      colorGroup.hidden = true;
    } else {
      colorGroup.hidden = false;
      for (const c of product.colors) {
        const dot = el("i");
        dot.style.background = c.id === "white" || c.id === "arctic white" ? "#f2efe6" : "#17191f";
        colorsEl.append(el("button", {
          type: "button", class: `swatch${c.id === state.color ? " active" : ""}`, onClick: () => { state.color = c.id; renderModal(); updateQuote(); },
        }, dot, c.name));
      }
    }

    // sizes
    const sizesEl = $("#modal-sizes");
    sizesEl.textContent = "";
    for (const s of product.sizes) {
      sizesEl.append(el("button", {
        type: "button", class: `chip${s.id === state.size ? " active" : ""}`, text: s.label,
        onClick: () => { state.size = s.id; renderModal(); updateQuote(); },
      }));
    }
    $("#form-country").value = countryName(state.country);
  }

  async function updateQuote() {
    const seq = ++state.quoteSeq;
    state.quote = null;
    const priceEl = $("#modal-price");
    const subEl = $("#modal-price-sub");
    priceEl.classList.remove("unavailable");
    priceEl.textContent = "…";
    subEl.textContent = "Contacting print partner";
    setPayEnabled(false);
    const r = await fetchJson(`${API_BASE}/api/quote?${quoteQuery()}`).catch((err) => ({ ok: false, status: 0, body: { sellable: false, reason: "network_error" } }));
    if (seq !== state.quoteSeq) return;
    state.quote = r.body;
    if (r.ok && r.body?.sellable) {
      priceEl.classList.remove("unavailable");
      priceEl.textContent = money(r.body.retail_price_usd);
      subEl.textContent = `All-in · ${r.body.size_label ? r.body.size_label + " · " : ""}${r.body.country}`;
      setPayEnabled(true);
    } else {
      const reason = r.body?.reason || r.body?.error || "quote_failed";
      priceEl.classList.add("unavailable");
      priceEl.textContent = REASON_TEXT[reason] || "Not available for this destination.";
      subEl.textContent = "Try another product or country";
      setPayEnabled(false);
    }
    updatePayLabel();
  }

  function setPayEnabled(enabled) {
    const btn = $("#pay-btn");
    btn.disabled = !enabled || state.busy;
    const alt = $("#atlos-btn");
    if (alt) alt.disabled = !enabled || state.busy;
  }

  function updatePayLabel() {
    const btn = $("#pay-btn");
    const alt = $("#atlos-btn");
    if (state.busy) return;
    if (state.quote?.sellable) btn.textContent = `Pay ${money(state.quote.retail_price_usd)} in USDC on Base`;
    else btn.textContent = "Pay with wallet";
    if (alt) alt.textContent = "Pay with BTC / ETH / USDT via ATLOS";
  }

  function openModal(designId) {
    if (!catalog) return;
    state.design = designId;
    state.product = "tee";
    state.color = "black";
    state.size = "m";
    state.country = catalog.countries.includes(state.country) ? state.country : "US";
    state.busy = false;
    $("#order-modal").hidden = false;
    document.body.style.overflow = "hidden";
    $("#order-form").hidden = false;
    $("#order-success").hidden = true;
    $("#form-error").hidden = true;
    $("#modal-country").value = state.country;
    renderModal();
    updateQuote();
    setTimeout(() => $("#modal-country").focus({ preventScroll: true }), 30);
  }

  function closeModal() {
    $("#order-modal").hidden = true;
    document.body.style.overflow = "";
    if (!$("#order-success").hidden) resetForm();
  }

  function resetForm() {
    $("#order-form").reset();
    $("#form-country").value = countryName(state.country);
    $("#form-error").hidden = true;
    $("#order-success").hidden = true;
    $("#order-form").hidden = false;
    state.busy = false;
    updatePayLabel();
    setPayEnabled(Boolean(state.quote?.sellable));
  }

  function showError(message) {
    const box = $("#form-error");
    box.textContent = message;
    box.hidden = false;
  }

  function collectBody() {
    const f = new FormData($("#order-form"));
    const get = (k) => String(f.get(k) || "").trim();
    return {
      client_request_id: `web-${(crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`)}`,
      buyer: {
        email: get("email"),
        first_name: get("first_name"),
        last_name: get("last_name"),
        phone_number: get("phone"),
      },
      shipping: {
        street_address: get("street_address"),
        extended_address: get("extended_address"),
        address_locality: get("address_locality"),
        address_region: get("address_region"),
        postal_code: get("postal_code"),
        address_country: state.country,
      },
      note: get("note"),
    };
  }

  function basicCheck(body) {
    const missing = [];
    if (!body.buyer.email) missing.push("email");
    if (!body.buyer.first_name) missing.push("first name");
    if (!body.buyer.last_name) missing.push("last name");
    if (!body.buyer.phone_number) missing.push("phone");
    if (!body.shipping.street_address) missing.push("street address");
    if (!body.shipping.address_locality) missing.push("city");
    if (!body.shipping.address_region) missing.push("state / region");
    if (!body.shipping.postal_code) missing.push("postal code");
    return missing;
  }

  async function pollStatus(orderId, link) {
    const statusEl = $("#success-status");
    const msgEl = $("#success-message");
    for (let i = 0; i < 6; i++) {
      await sleep(i === 0 ? 2500 : 3000);
      const r = await fetchJson(`${API_BASE}/api/orders/${orderId}`).catch(() => null);
      if (r?.ok && r.body?.order) {
        const o = r.body.order;
        statusEl.textContent = o.status;
        if (o.status === "paid") msgEl.textContent = "Payment settled and order recorded. It is queued for print-on-demand fulfillment.";
        else if (o.status === "fulfilled") msgEl.textContent = `Fulfilled. Supplier order: ${o.supplier_order_id || "sent to print lab"}.`;
        else if (o.status === "fulfillment_failed") msgEl.textContent = "Payment settled, but fulfillment needs attention. We will contact you by email.";
        if (["paid", "fulfilled", "fulfillment_failed"].includes(o.status)) return;
      } else {
        statusEl.textContent = "settling…";
      }
    }
    statusEl.textContent = "settling — check the status link in a minute";
  }

  async function prepareOrderBody() {
    $("#form-error").hidden = true;
    if (!state.quote?.sellable) throw new Error("Get a valid all-in quote first.");
    const body = collectBody();
    const missing = basicCheck(body);
    if (missing.length) throw new Error(`Please fill in: ${missing.join(", ")}.`);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(body.buyer.email)) throw new Error("Please enter a valid email.");
    const qs = quoteQuery();
    const pre = await fetchJson(`${API_BASE}/api/orders/validate?${qs}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!pre.ok || !pre.body?.valid) {
      const problems = pre.body?.problems?.length ? pre.body.problems.join("; ") : (pre.body?.message || pre.body?.error || "Order validation failed.");
      throw new Error(problems);
    }
    state.quote = pre.body.quote;
    return { body, qs };
  }

  async function onAtlosPay() {
    if (state.busy) return;
    $("#form-error").hidden = true;
    try {
      state.busy = true;
      setPayEnabled(false);
      const btn = $("#atlos-btn");
      btn.textContent = "Creating ATLOS checkout…";
      const { body, qs } = await prepareOrderBody();
      const result = await fetchJson(`${API_BASE}/api/atlos/order?${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!result.ok || !result.body?.payment_link) {
        const code = result.body?.error || "";
        if (code === "atlos_not_configured") throw new Error("Multi-coin checkout is not configured right now. Please use USDC on Base.");
        throw new Error(result.body?.message || code || `HTTP ${result.status}`);
      }
      btn.textContent = "Redirecting to ATLOS…";
      window.location.assign(result.body.payment_link);
      return;
    } catch (err) {
      showError(String(err?.message || err));
      state.busy = false;
      setPayEnabled(Boolean(state.quote?.sellable));
      updatePayLabel();
      const btn = $("#atlos-btn");
      if (btn) btn.textContent = "Pay with BTC / ETH / USDT via ATLOS";
    }
  }

  async function onPay(event) {
    event.preventDefault();
    if (state.busy) return;
    $("#form-error").hidden = true;
    if (!state.quote?.sellable) { showError("Get a valid all-in quote first."); return; }
    if (!window.hasEvmWallet || !window.hasEvmWallet()) {
      showError("No EVM wallet found in this browser. Use a browser wallet with Base and USDC, or choose the ATLOS option for BTC / ETH / USDT, or point an agent at /llms.txt.");
      return;
    }
    state.busy = true;
    setPayEnabled(false);
    const btn = $("#pay-btn");
    btn.textContent = "Checking order…";
    try {
      const { body, qs } = await prepareOrderBody();
      btn.textContent = "Confirm in your wallet…";
      const result = await window.pay402(`${API_BASE}/api/orders?${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!result.ok || !result.body?.ok) {
        const code = result.body?.error || result.body?.reason || "";
        const detail = result.body?.message || result.body?.error || `HTTP ${result.status}`;
        const problems = result.body?.problems?.length ? `: ${result.body.problems.join("; ")}` : "";
        if (PAY_ERROR_TEXT[code]) throw new Error(friendlyPayError(code));
        throw new Error(`${detail}${problems}`);
      }
      const orderId = result.body.order_id;
      const statusUrl = `${API_BASE}/api/orders/${orderId}`;
      $("#order-form").hidden = true;
      $("#order-success").hidden = false;
      $("#success-order-id").textContent = orderId;
      $("#success-message").textContent = "Payment verified. Settlement completes in a few seconds, then the order is recorded and queued for fulfillment.";
      $("#success-status").textContent = "settling…";
      $("#success-status-link").href = statusUrl;
      pollStatus(orderId, statusUrl);
    } catch (err) {
      let msg = String(err?.message || err);
      if (err?.code === 4001 || /user rejected|rejected the request|denied transaction/i.test(msg)) msg = "Payment cancelled in your wallet. Nothing was charged.";
      else if (err?.code === "NO_WALLET") msg = "No EVM wallet found in this browser.";
      else if (PAY_ERROR_TEXT[msg]) msg = friendlyPayError(msg);
      showError(msg);
    } finally {
      state.busy = false;
      setPayEnabled(Boolean(state.quote?.sellable));
      updatePayLabel();
    }
  }

  // ---------- init ----------

  async function init() {
    Object.assign(els, { modal: $("#order-modal") });
    try {
      const res = await fetch(`${API_BASE}/api/catalog`);
      if (!res.ok) throw new Error(`catalog HTTP ${res.status}`);
      catalog = await res.json();
    } catch (err) {
      $("#design-grid").textContent = `Could not load the drop right now (${err.message}). Please refresh in a moment.`;
      return;
    }
    state.country = detectCountry(catalog.countries || ["US"]);
    populateCountries();
    buildDesignPicker();
    renderCards();

    $("#modal-country").addEventListener("change", (e) => {
      state.country = e.target.value;
      $("#form-country").value = countryName(state.country);
      updateQuote();
    });
    document.querySelectorAll("#modal-products button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.product = btn.dataset.product;
        if (state.product === "poster") { state.color = "default"; state.size = "one"; }
        else if (state.product === "tee") { state.color = "black"; state.size = "m"; }
        else { state.color = "black"; state.size = "m"; }
        renderModal();
        updateQuote();
      });
    });
    $("#order-form").addEventListener("submit", onPay);
    $("#atlos-btn")?.addEventListener("click", onAtlosPay);
    document.querySelectorAll("[data-close-modal]").forEach((n) => n.addEventListener("click", closeModal));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#order-modal").hidden) closeModal(); });
    document.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const target = document.querySelector(btn.dataset.copyTarget);
        if (!target) return;
        try {
          await navigator.clipboard.writeText(target.textContent);
          const old = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => { btn.textContent = old; }, 1500);
        } catch (_) {
          btn.textContent = "Select & copy";
          setTimeout(() => { btn.textContent = "Copy example"; }, 1500);
        }
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
