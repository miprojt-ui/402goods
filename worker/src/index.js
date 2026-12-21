import { Hono } from "hono";
import { cors } from "hono/cors";
import { paymentMiddleware, x402ResourceServer } from "@x402/hono";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { registerExactEvmScheme } from "@x402/evm/exact/server";
import { declareDiscoveryExtension } from "@x402/extensions/bazaar";
import {
  DESIGNS,
  DESIGN_IDS,
  PRODUCTS,
  PRODUCT_IDS,
  COUNTRIES,
  normalizeCountry,
  normalizeProduct,
  normalizeDesign,
  resolveColor,
  resolveSize,
  artworkUrl,
  retailPrice,
  publicCatalog,
} from "./catalog.js";

const app = new Hono();

const NETWORK = process.env.PAYMENT_NETWORK || "eip155:8453";
const PAY_TO = process.env.PAY_TO;
const FACILITATOR_URL = process.env.FACILITATOR_URL || "https://facilitator.payai.network";
const STABLEPRINT_URL = (process.env.STABLEPRINT_URL || "https://stableprint.dev").replace(/\/$/, "");
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || "https://merch402-api.x402-crypto-price.workers.dev").replace(/\/$/, "");
const PUBLIC_SITE_URL = (process.env.PUBLIC_SITE_URL || "https://miprojt-ui.github.io/402goods").replace(/\/$/, "");
const ORDERS_REPO = process.env.GITHUB_ORDERS_REPO || "miprojt-ui/402goods-orders";
const ORDERS_BRANCH = process.env.ORDERS_BRANCH || "main";
const CONTACT_EMAIL = "miprojt@gmail.com";
const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const SERVICE_NAME = "402 Goods";
const SERVICE_DESCRIPTION =
  "USDC-only print-on-demand merch for the agent economy. Choose an original 402 Goods design, get an all-in price for your destination, pay in USDC on Base via x402, and Prodigi prints and ships the order. No account, no card, no cart.";

if (!PAY_TO) throw new Error("PAY_TO is required");

// ---------- tiny helpers ----------

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUtf8(b64) {
  const binary = atob(String(b64).replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function nowIso() {
  return new Date().toISOString();
}

function queryFromAdapter(adapter) {
  const out = {};
  for (const [k, v] of Object.entries(adapter.getQueryParams() || {})) {
    out[k] = Array.isArray(v) ? v[0] : v;
  }
  return out;
}

// ---------- quote cache + StablePrint ----------

const quoteCache = new Map();
const QUOTE_TTL_MS = 90_000;

function cacheKey(p) {
  return [p.product, p.design, p.size, p.color, p.country].join("|");
}

function parseOrderParams(raw) {
  const country = normalizeCountry(raw.country || raw.destination_country_code);
  const product = normalizeProduct(raw.product);
  const design = normalizeDesign(raw.design);
  if (!country) return { error: "invalid_country", message: "country must be an ISO-3166-1 alpha-2 code, e.g. US" };
  if (!product) return { error: "invalid_product", message: `product must be one of: ${PRODUCT_IDS.join(", ")}` };
  if (!design) return { error: "invalid_design", message: `design must be one of: ${DESIGN_IDS.join(", ")}` };
  const colorObj = resolveColor(product, raw.color || (product === "poster" ? "default" : ""));
  if (!colorObj) {
    const allowed = PRODUCTS[product].colors.map((c) => c.id).join(", ");
    return { error: "invalid_color", message: `color must be one of: ${allowed}` };
  }
  const size = resolveSize(product, raw.size || (product === "poster" ? "one" : ""));
  if (!size) {
    const allowed = PRODUCTS[product].sizes.join(", ");
    return { error: "invalid_size", message: `size must be one of: ${allowed}` };
  }
  return { product, design, color: colorObj.id, colorObj, size, country };
}

async function quoteStablePrint(params) {
  const product = PRODUCTS[params.product];
  const attributes = {};
  if (params.product !== "poster") {
    attributes.color = params.color;
    attributes.size = params.size;
  }
  const body = {
    destination_country_code: params.country,
    currency_code: "USD",
    items: [
      {
        sku: product.supplierSku,
        copies: 1,
        attributes,
        print_areas: product.printAreas,
      },
    ],
  };
  let res;
  try {
    res = await fetch(`${STABLEPRINT_URL}/api/quotes`, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "402goods-api/1.0" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (err) {
    return { sellable: false, reason: "supplier_quote_unreachable" };
  }
  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    data = null;
  }
  if (!res.ok || !data) {
    const issue = data?.details?.issues?.[0];
    let reason = "supplier_quote_failed";
    if (issue?.error === "product_not_available_for_destination") reason = "not_available_for_destination";
    else if (issue?.error === "missing_required_print_area") reason = "supplier_configuration_error";
    else if (issue?.error) reason = String(issue.error);
    return { sellable: false, reason };
  }
  if (!data.sellable || (Array.isArray(data.blocking_quote_issues) && data.blocking_quote_issues.length > 0)) {
    return {
      sellable: false,
      reason: data.blocking_quote_issues?.[0]?.code || "not_sellable_for_destination",
    };
  }
  const cost = Number(data.total);
  if (!Number.isFinite(cost) || cost <= 0) return { sellable: false, reason: "invalid_supplier_quote" };
  if (cost > product.maxSupplierCost) return { sellable: false, reason: "shipping_cost_too_high_for_product" };
  const retail = retailPrice(cost);
  return {
    sellable: true,
    supplier_cost_usd: cost,
    retail_price_usd: retail,
    margin_usd: Number((retail - cost).toFixed(2)),
    supplier_shipping_method: data.selected_shipping_method || "budget",
    supplier_pricing_policy: data.pricing_policy || null,
  };
}

async function quote(params) {
  const key = cacheKey(params);
  const cached = quoteCache.get(key);
  if (cached && cached.expires > Date.now()) return cached.value;
  const value = await quoteStablePrint(params);
  quoteCache.set(key, { value, expires: Date.now() + QUOTE_TTL_MS });
  if (quoteCache.size > 500) {
    for (const [k, v] of quoteCache) {
      if (v.expires <= Date.now()) quoteCache.delete(k);
    }
  }
  return value;
}

function publicQuote(params, q) {
  const product = PRODUCTS[params.product];
  const design = DESIGNS.find((d) => d.id === params.design);
  return {
    sellable: q.sellable,
    ...(q.sellable
      ? {
          retail_price_usd: q.retail_price_usd,
          currency: "USD",
          all_in: true,
          product: params.product,
          design: params.design,
          color: params.color,
          size: params.size,
          size_label: product.sizeLabels[params.size] || params.size,
          country: params.country,
          title: `${design?.name || params.design} — ${product.name}`,
        }
      : { reason: q.reason }),
  };
}

// ---------- order validation ----------

const CLIENT_ID_RE = /^[A-Za-z0-9._:-]{8,128}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+0-9()\-.\s]{5,30}$/;

function str(v, max = 200) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

function validateOrderBody(body, params) {
  const problems = [];
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { problems: ["body must be a JSON object"], value: null };
  }
  const clientRequestId = str(body.client_request_id, 128);
  if (!CLIENT_ID_RE.test(clientRequestId)) {
    problems.push("client_request_id is required and must match ^[A-Za-z0-9._:-]{8,128}$");
  }
  const buyerIn = body.buyer && typeof body.buyer === "object" ? body.buyer : {};
  const shipIn = body.shipping && typeof body.shipping === "object" ? body.shipping : {};
  const email = str(buyerIn.email, 254);
  const firstName = str(buyerIn.first_name, 100);
  const lastName = str(buyerIn.last_name, 100);
  const phone = str(buyerIn.phone_number, 30);
  const street = str(shipIn.street_address, 250);
  const extended = str(shipIn.extended_address, 250);
  const city = str(shipIn.address_locality, 150);
  const region = str(shipIn.address_region, 150);
  const postal = str(shipIn.postal_code, 40);
  const shipCountry = normalizeCountry(shipIn.address_country || params.country);
  if (!EMAIL_RE.test(email)) problems.push("buyer.email must be a valid email address");
  if (!firstName) problems.push("buyer.first_name is required");
  if (!lastName) problems.push("buyer.last_name is required");
  if (!PHONE_RE.test(phone)) problems.push("buyer.phone_number is required (5-30 chars, digits/plus/spaces)");
  if (!street) problems.push("shipping.street_address is required");
  if (!city) problems.push("shipping.address_locality (city) is required");
  if (!region) problems.push("shipping.address_region (state/province) is required");
  if (!postal) problems.push("shipping.postal_code is required");
  if (!shipCountry) problems.push("shipping.address_country must be an ISO-3166-1 alpha-2 code");
  else if (shipCountry !== params.country) problems.push(`shipping.address_country (${shipCountry}) must match the quoted country (${params.country})`);
  const note = str(body.note, 500);
  return {
    problems,
    value: {
      client_request_id: clientRequestId,
      buyer: { email, first_name: firstName, last_name: lastName, phone_number: phone },
      shipping: {
        street_address: street,
        extended_address: extended || null,
        address_locality: city,
        address_region: region,
        postal_code: postal,
        address_country: shipCountry || params.country,
      },
      note: note || null,
    },
  };
}

// ---------- order persistence (private GitHub repo) ----------

const GH_TOKEN = () => process.env.GITHUB_TOKEN || "";
const GH_HEADERS = () => ({
  authorization: `Bearer ${GH_TOKEN()}`,
  accept: "application/vnd.github+json",
  "user-agent": "402goods-api",
  "content-type": "application/json",
});

async function githubGetFile(path) {
  if (!GH_TOKEN()) return { configured: false, status: 0, file: null };
  const res = await fetch(
    `https://api.github.com/repos/${ORDERS_REPO}/contents/${path}?ref=${encodeURIComponent(ORDERS_BRANCH)}`,
    { headers: GH_HEADERS() },
  );
  if (res.status === 404) return { configured: true, status: 404, file: null };
  if (!res.ok) return { configured: true, status: res.status, file: null, error: (await res.text()).slice(0, 200) };
  const data = await res.json();
  let json = null;
  try {
    json = JSON.parse(base64ToUtf8(data.content || ""));
  } catch (_) {
    json = null;
  }
  return { configured: true, status: 200, file: { ...data, json } };
}

async function githubPutFile(path, json, message) {
  if (!GH_TOKEN()) return { ok: false, skipped: true, reason: "GITHUB_TOKEN not configured" };
  const existing = await githubGetFile(path);
  const body = {
    message,
    content: utf8ToBase64(JSON.stringify(json, null, 2)),
    branch: ORDERS_BRANCH,
  };
  if (existing.file?.sha) body.sha = existing.file.sha;
  const res = await fetch(`https://api.github.com/repos/${ORDERS_REPO}/contents/${path}`, {
    method: "PUT",
    headers: GH_HEADERS(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = (await res.text()).slice(0, 300);
    return { ok: false, status: res.status, error: text };
  }
  return { ok: true };
}

async function clientIdAlreadyUsed(clientRequestId) {
  const hash = await sha256Hex(clientRequestId);
  const r = await githubGetFile(`orders/by-client/${hash.slice(0, 40)}.json`);
  if (r.status === 200) return true;
  return false;
}

function sanitizeOrder(order) {
  return {
    order_id: order.order_id,
    status: order.status,
    product: order.product,
    design: order.design,
    size: order.size,
    color: order.color,
    country: order.country,
    quantity: order.quantity,
    retail_price_usd: order.retail_price_usd,
    currency: "USD",
    created_at: order.created_at,
    updated_at: order.updated_at,
    paid_at: order.paid_at || null,
    fulfilled_at: order.fulfilled_at || null,
    supplier_order_id: order.supplier_order_id || null,
    tracking: order.tracking || null,
    payment: order.payment ? { tx_hash: order.payment.tx_hash || null, network: order.payment.network || NETWORK } : null,
  };
}

// ---------- x402 setup ----------

const facilitator = new HTTPFacilitatorClient({ url: FACILITATOR_URL, timeoutMs: 25_000 });
const resourceServer = new x402ResourceServer(facilitator);
registerExactEvmScheme(resourceServer, { networks: [NETWORK] });

// Pending orders created in the paid handler, keyed by client_request_id.
// The onAfterSettle hook consumes the record only after the facilitator settles payment.
const pendingOrders = new Map();

resourceServer.onAfterSettle(async (ctx) => {
  try {
    if (!ctx?.result?.success) return;
    let clientRequestId = null;
    try {
      const adapter = ctx.transportContext?.request?.adapter;
      if (adapter && typeof adapter.getBody === "function") {
        const b = await adapter.getBody();
        if (b && typeof b === "object" && typeof b.client_request_id === "string") {
          clientRequestId = b.client_request_id.trim();
        }
      }
    } catch (_) {
      // body cache should normally work; fall back to the single pending record if unambiguous
    }
    let record = null;
    if (clientRequestId && pendingOrders.has(clientRequestId)) {
      record = pendingOrders.get(clientRequestId);
      pendingOrders.delete(clientRequestId);
    } else if (pendingOrders.size === 1) {
      const [k, v] = pendingOrders.entries().next().value;
      record = v;
      pendingOrders.delete(k);
    }
    if (!record) {
      console.error("settled order had no pending record", { hasClientRequestId: Boolean(clientRequestId) });
      return;
    }
    record.status = "paid";
    record.paid_at = nowIso();
    record.updated_at = record.paid_at;
    const result = ctx.result || {};
    record.payment = {
      network: result.network || NETWORK,
      tx_hash: result.transaction || null,
      payer: result.payer || ctx.paymentPayload?.payload?.authorization?.from || null,
      settled_at: record.paid_at,
    };
    const put1 = await githubPutFile(`orders/${record.order_id}.json`, record, `order ${record.order_id} paid (${record.design}/${record.product})`);
    const hash = await sha256Hex(record.client_request_id);
    const marker = {
      order_id: record.order_id,
      client_request_id: record.client_request_id,
      created_at: record.created_at,
      product: record.product,
      design: record.design,
    };
    const put2 = await githubPutFile(`orders/by-client/${hash.slice(0, 40)}.json`, marker, `order ${record.order_id} client id marker`);
    if (!put1.ok || !put2.ok) {
      console.error("order persistence failed", { order_id: record.order_id, put1, put2 });
    }
  } catch (err) {
    console.error("onAfterSettle hook error", String(err?.message || err));
  }
});

const orderPaymentOption = {
  scheme: "exact",
  network: NETWORK,
  payTo: PAY_TO,
  maxTimeoutSeconds: 300,
  price: async (context) => {
    // Unpaid discovery/scanner probes may omit query params. Always return a valid
    // 402 challenge; the handler rejects malformed or unsellable orders before
    // settlement, so a probe can never be charged for an invalid order.
    const params = parseOrderParams(queryFromAdapter(context.adapter));
    if (params.error) return "$34.99";
    const q = await quote(params).catch(() => ({ sellable: false }));
    if (!q.sellable) return "$34.99";
    return `$${q.retail_price_usd.toFixed(2)}`;
  },
};

const paidMiddleware = paymentMiddleware(
  {
    "POST /api/orders": {
      accepts: [orderPaymentOption],
      resource: `${PUBLIC_BASE_URL}/api/orders`,
      description:
        "Order 402 Goods print-on-demand merch. Query params select product, design, size, color and destination country; body carries client_request_id, buyer and shipping. The all-in price is quoted live from the destination; pay in USDC on Base via x402.",
      mimeType: "application/json",
      serviceName: SERVICE_NAME,
      tags: ["merch", "print-on-demand", "physical-goods", "x402", "usdc", "base", "shipping"],
      iconUrl: `${PUBLIC_SITE_URL}/assets/og.png`,
      extensions: {
        ...declareDiscoveryExtension({
          input: {
            product: "tee",
            design: "402",
            size: "m",
            color: "black",
            country: "US",
            client_request_id: "order-example-001",
            buyer: { email: "buyer@example.com", first_name: "Ada", last_name: "Lovelace", phone_number: "+15550101000" },
            shipping: {
              street_address: "1 Main St",
              address_locality: "Austin",
              address_region: "TX",
              postal_code: "78701",
              address_country: "US",
            },
          },
          inputSchema: {
            type: "object",
            properties: {
              product: { type: "string", enum: PRODUCT_IDS },
              design: { type: "string", enum: DESIGN_IDS },
              size: { type: "string", enum: ["s", "m", "l", "xl", "2xl", "one"] },
              color: { type: "string", enum: ["black", "white", "arctic white", "default"] },
              country: { type: "string", pattern: "^[A-Za-z]{2}$" },
              client_request_id: { type: "string", minLength: 8, maxLength: 128 },
              buyer: { type: "object" },
              shipping: { type: "object" },
            },
            required: ["product", "design", "size", "color", "country", "client_request_id", "buyer", "shipping"],
          },
          bodyType: "json",
          output: {
            example: {
              ok: true,
              order_id: "ord_0123456789abcdef",
              status: "payment_verified",
              message: "Payment verified; settlement completes in a few seconds. Order is recorded after settlement and queued for print-on-demand fulfillment.",
              poll: `${PUBLIC_BASE_URL}/api/orders/ord_0123456789abcdef`,
            },
            schema: { type: "object" },
          },
        }),
      },
    },
  },
  resourceServer,
  undefined,
  undefined,
  false,
);

let facilitatorInitialization;

app.use("*", cors({
  origin: "*",
  allowMethods: ["GET", "POST", "OPTIONS"],
  // The official @x402/fetch browser wrapper sets Access-Control-Expose-Headers on the
  // retried request, so the preflight must allow it. Allow both payment header versions.
  allowHeaders: [
    "Content-Type",
    "Authorization",
    "X-PAYMENT",
    "Payment-Signature",
    "PAYMENT-SIGNATURE",
    "PAYMENT-RESPONSE",
    "X-PAYMENT-RESPONSE",
    "X-Client-Request-Id",
    "Access-Control-Expose-Headers",
  ],
  exposeHeaders: ["PAYMENT-REQUIRED", "PAYMENT-RESPONSE", "X-PAYMENT-RESPONSE", "WWW-Authenticate", "X-Order-Id"],
  maxAge: 86400,
}));

app.use(async (c, next) => {
  if (c.req.method === "POST" && c.req.path === "/api/orders") {
    if (!facilitatorInitialization) {
      facilitatorInitialization = resourceServer.initialize().catch((error) => {
        facilitatorInitialization = undefined;
        throw error;
      });
    }
    await facilitatorInitialization;
    return paidMiddleware(c, next);
  }
  return next();
});

// ---------- free endpoints ----------

const DISCOVERY_ACCEPTS = [
  {
    scheme: "exact",
    network: NETWORK,
    amount: "24990000",
    asset: USDC_BASE,
    payTo: PAY_TO,
    maxTimeoutSeconds: 300,
    extra: { name: "USD Coin", version: "2" },
  },
];

const DISCOVERY_MANIFEST = {
  x402Version: 2,
  resource: `${PUBLIC_BASE_URL}/api/orders`,
  method: "POST",
  description: SERVICE_DESCRIPTION,
  mimeType: "application/json",
  accepts: DISCOVERY_ACCEPTS,
  resources: [
    {
      url: `${PUBLIC_BASE_URL}/api/orders`,
      method: "POST",
      description: SERVICE_DESCRIPTION,
      accepts: DISCOVERY_ACCEPTS,
    },
  ],
};

for (const path of ["/.well-known/x402", "/.well-known/x402.json"]) {
  app.get(path, (c) => c.json(DISCOVERY_MANIFEST));
}

app.get("/", (c) =>
  c.json({
    service: "402 Goods",
    tagline: "Print-on-demand merch for the agent economy.",
    description: SERVICE_DESCRIPTION,
    site: PUBLIC_SITE_URL,
    payment: { protocol: "x402", network: NETWORK, chain: "Base", asset: "USDC", assetContract: USDC_BASE, payTo: PAY_TO },
    free: {
      catalog: `${PUBLIC_BASE_URL}/api/catalog`,
      quote: `${PUBLIC_BASE_URL}/api/quote?product=tee&design=402&size=m&color=black&country=US`,
      validate: `${PUBLIC_BASE_URL}/api/orders/validate`,
      status: `${PUBLIC_BASE_URL}/api/orders/{order_id}`,
      docs: ["/llms.txt", "/openapi.json", "/.well-known/x402"],
    },
    paid: {
      order: `${PUBLIC_BASE_URL}/api/orders`,
      method: "POST",
      note: "Append product, design, size, color, country as query params. Returns 402 with live all-in price in USDC on Base.",
    },
    fulfillment: "StablePrint -> Prodigi network. Made to order. No account, no card, no KYC.",
    contact: CONTACT_EMAIL,
  }),
);

app.get("/health", (c) => c.json({ ok: true, service: "402goods-api", time: nowIso() }));

app.get("/.well-known/a2a-marketplace-claim.txt", (c) => {
  const tokens = String(process.env.HANDORA_CLAIM_TOKENS || "")
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return c.text("", 404);
  return c.text(tokens.join("\n") + "\n", 200, { "content-type": "text/plain; charset=utf-8" });
});

app.get("/api/catalog", (c) => c.json(publicCatalog()));

app.get("/api/quote", async (c) => {
  const params = parseOrderParams(c.req.query());
  if (params.error) return c.json({ sellable: false, error: params.error, message: params.message }, 400);
  const q = await quote(params);
  return c.json(publicQuote(params, q));
});

app.post("/api/orders/validate", async (c) => {
  const params = parseOrderParams(c.req.query());
  if (params.error) return c.json({ valid: false, error: params.error, message: params.message }, 400);
  let body = null;
  try {
    body = await c.req.json();
  } catch (_) {
    return c.json({ valid: false, problems: ["request body must be valid JSON"] }, 400);
  }
  const v = validateOrderBody(body, params);
  const q = await quote(params);
  const problems = [...v.problems];
  if (!q.sellable) problems.unshift(`destination_not_sellable: ${q.reason}`);
  return c.json({
    valid: problems.length === 0,
    problems,
    quote: publicQuote(params, q),
    next:
      problems.length === 0
        ? {
            method: "POST",
            url: `${PUBLIC_BASE_URL}/api/orders?product=${params.product}&design=${params.design}&size=${encodeURIComponent(params.size)}&color=${encodeURIComponent(params.color)}&country=${params.country}`,
            note: "Send the same body with an x402 payment header. Inspect the 402 challenge first; the paid amount equals quote.retail_price_usd in USDC on Base.",
          }
        : null,
    docs: `${PUBLIC_BASE_URL}/llms.txt`,
  });
});

app.get("/api/orders/:orderId", async (c) => {
  const orderId = c.req.param("orderId");
  if (!/^ord_[a-f0-9]{16,64}$/.test(orderId)) return c.json({ error: "invalid_order_id" }, 400);
  const file = await githubGetFile(`orders/${orderId}.json`);
  if (!file.configured) return c.json({ error: "order_storage_not_configured" }, 503);
  if (file.status === 404 || !file.file?.json) return c.json({ error: "order_not_found" }, 404);
  return c.json({ order: sanitizeOrder(file.file.json) });
});

// Paid order handler. Runs only after x402 verification; settlement happens after a 2xx response.
app.post("/api/orders", async (c) => {
  const rawQuery = c.req.query();
  const params = parseOrderParams(rawQuery);
  if (params.error) return c.json({ error: params.error, message: params.message }, 400);
  let body;
  try {
    body = await c.req.json();
  } catch (_) {
    return c.json({ error: "invalid_json", message: "Request body must be valid JSON." }, 400);
  }
  const v = validateOrderBody(body, params);
  if (v.problems.length > 0) {
    return c.json({ error: "validation_failed", problems: v.problems }, 400);
  }
  const q = await quote(params);
  if (!q.sellable) return c.json({ error: "not_sellable", reason: q.reason }, 400);
  try {
    if (await clientIdAlreadyUsed(v.value.client_request_id)) {
      return c.json(
        { error: "duplicate_client_request_id", message: "This client_request_id was already used for a settled order. Use a new client_request_id for a new order." },
        409,
      );
    }
  } catch (err) {
    console.error("client id duplicate check failed", String(err?.message || err));
  }
  const product = PRODUCTS[params.product];
  const orderId = `ord_${crypto.randomUUID().replace(/-/g, "")}`;
  const record = {
    order_id: orderId,
    status: "payment_verified",
    created_at: nowIso(),
    updated_at: nowIso(),
    product: params.product,
    design: params.design,
    size: params.size,
    color: params.color,
    country: params.country,
    quantity: 1,
    retail_price_usd: q.retail_price_usd,
    supplier_cost_usd: q.supplier_cost_usd,
    margin_usd: q.margin_usd,
    supplier_sku: product.supplierSku,
    print_areas: product.printAreas,
    attributes: params.product === "poster" ? {} : { color: params.color, size: params.size },
    art_url: artworkUrl(params.design, params.product, params.colorObj),
    client_request_id: v.value.client_request_id,
    buyer: v.value.buyer,
    shipping: v.value.shipping,
    note: v.value.note,
    payment: null,
    fulfillment: { supplier: "stableprint", status: "not_started" },
  };
  pendingOrders.set(v.value.client_request_id, record);
  // Avoid unbounded memory growth in a long-lived isolate.
  if (pendingOrders.size > 100) {
    const oldest = pendingOrders.keys().next().value;
    pendingOrders.delete(oldest);
  }
  c.header("X-Order-Id", orderId);
  return c.json({
    ok: true,
    order_id: orderId,
    status: "payment_verified",
    retail_price_usd: q.retail_price_usd,
    currency: "USD",
    message:
      "Payment verified; settlement completes in a few seconds. The order is recorded after settlement and queued for print-on-demand fulfillment. Poll the order status endpoint; the first status after payment is 'paid'.",
    poll: `${PUBLIC_BASE_URL}/api/orders/${orderId}`,
  });
});

// ---------- docs ----------

app.get("/llms.txt", (c) =>
  c.text(`# 402 Goods — print-on-demand merch for the agent economy

${SERVICE_DESCRIPTION}

## What you can buy
- Original designs: ${DESIGNS.map((d) => `${d.id} ("${d.name}")`).join(", ")}.
- Products: ${PRODUCT_IDS.map((id) => `${id} = ${PRODUCTS[id].name} (${PRODUCTS[id].subtitle}; colors: ${PRODUCTS[id].colors.map((c) => c.id).join("/")}; sizes: ${PRODUCTS[id].sizes.join("/")})`).join("; ")}.
- Fulfillment: StablePrint (${STABLEPRINT_URL}) submits the order to the Prodigi print-on-demand network. Production usually takes 2–7 business days plus shipping. Tracking/status is exposed through GET /api/orders/{order_id} once available.
- Contact: ${CONTACT_EMAIL}

## Pricing
${retailPriceNote()}
Prices are all-in USD (production + shipping + regional reserve). No cart, no account, no card, no KYC. Payment is USDC on Base (${NETWORK}) through x402 exact payments.

## Free discovery and quote
1. GET ${PUBLIC_BASE_URL}/api/catalog
2. GET ${PUBLIC_BASE_URL}/api/quote?product=tee&design=402&size=m&color=black&country=US
   Returns { sellable, retail_price_usd, currency: "USD", ... }. If sellable=false, try another product/destination.
3. POST ${PUBLIC_BASE_URL}/api/orders/validate?product=tee&design=402&size=m&color=black&country=US
   with the same JSON body you will send to the paid order endpoint. Returns { valid, problems, quote, next }.

## Paid order (x402)
POST ${PUBLIC_BASE_URL}/api/orders?product=tee&design=402&size=m&color=black&country=US
Headers: Content-Type: application/json, plus the x402 payment header on the retry.
Body:
{
  "client_request_id": "unique-id-8-to-128-chars",
  "buyer": { "email": "buyer@example.com", "first_name": "Ada", "last_name": "Lovelace", "phone_number": "+15550101000" },
  "shipping": { "street_address": "1 Main St", "extended_address": "", "address_locality": "Austin", "address_region": "TX", "postal_code": "78701", "address_country": "US" },
  "note": "optional"
}

The first unpaid call returns HTTP 402 with a PAYMENT-REQUIRED header. The amount is the live all-in retail price in USDC on Base, paid to ${PAY_TO}. A compliant x402 client can sign and retry automatically. IMPORTANT: some x402 client defaults cap a single payment at $1; set your per-payment cap to at least $70 (or your chosen product price) before paying.
After a 2xx response the facilitator settles the USDC payment; the order is then recorded for fulfillment. Poll GET ${PUBLIC_BASE_URL}/api/orders/{order_id}. Order status values: paid (recorded, awaiting fulfillment), fulfilled, fulfillment_failed. Only settled payments are counted; an unpaid 402 is not an order.

## Notes for agents
- product/design/size/color/country MUST be query parameters on POST /api/orders so the price can be quoted before payment.
- Use a new client_request_id for each order; reusing a settled id is rejected with 409 and should not be paid.
- Physical goods require a real, complete shipping address and phone number. Do not invent or reuse someone else's shipping details.
- We do not store payment credentials and never ask for keys or seed phrases.
`));

function retailPriceNote() {
  return "Retail price = supplier all-in cost + max($8, 30% of cost), rounded up to .99, quoted live for the destination country.";
}

app.get("/openapi.json", (c) =>
  c.json({
    openapi: "3.1.0",
    info: {
      title: "402 Goods",
      version: "1.0.0",
      description: SERVICE_DESCRIPTION,
      contact: { email: CONTACT_EMAIL, url: PUBLIC_SITE_URL },
      "x-guidance": `Start with GET /api/quote and POST /api/orders/validate. The paid POST /api/orders route uses x402 exact USDC payments on Base (${NETWORK}) with a dynamic all-in price. product, design, size, color, country are query parameters; buyer, shipping and client_request_id are JSON body fields. Set x402 client per-payment cap to at least $70 because merch orders cost more than $1. Full agent guide: /llms.txt`,
    },
    servers: [{ url: PUBLIC_BASE_URL }],
    paths: {
      "/": { get: { summary: "Service metadata", responses: { "200": { description: "Metadata" } } } },
      "/health": { get: { summary: "Health check", responses: { "200": { description: "Healthy" } } } },
      "/api/catalog": { get: { summary: "Catalog of designs, products and options", responses: { "200": { description: "Catalog" } } } },
      "/api/quote": {
        get: {
          summary: "Free all-in retail quote for product, design, size, color and destination country",
          parameters: [
            { name: "product", in: "query", required: true, schema: { type: "string", enum: PRODUCT_IDS } },
            { name: "design", in: "query", required: true, schema: { type: "string", enum: DESIGN_IDS } },
            { name: "size", in: "query", required: true, schema: { type: "string" } },
            { name: "color", in: "query", required: true, schema: { type: "string" } },
            { name: "country", in: "query", required: true, schema: { type: "string", pattern: "^[A-Za-z]{2}$" } },
          ],
          responses: { "200": { description: "Quote" }, "400": { description: "Invalid parameters" } },
        },
      },
      "/api/orders/validate": {
        post: {
          summary: "Free preflight: validate body and quote before paying",
          parameters: [
            { name: "product", in: "query", required: true, schema: { type: "string" } },
            { name: "design", in: "query", required: true, schema: { type: "string" } },
            { name: "size", in: "query", required: true, schema: { type: "string" } },
            { name: "color", in: "query", required: true, schema: { type: "string" } },
            { name: "country", in: "query", required: true, schema: { type: "string" } },
          ],
          responses: { "200": { description: "Validation and quote" } },
        },
      },
      "/api/orders": {
        post: {
          summary: "Paid order via x402 (dynamic all-in price in USDC on Base)",
          parameters: [
            { name: "product", in: "query", required: true, schema: { type: "string", enum: PRODUCT_IDS } },
            { name: "design", in: "query", required: true, schema: { type: "string", enum: DESIGN_IDS } },
            { name: "size", in: "query", required: true, schema: { type: "string" } },
            { name: "color", in: "query", required: true, schema: { type: "string" } },
            { name: "country", in: "query", required: true, schema: { type: "string" } },
          ],
          "x-payment-info": { protocols: [{ x402: {} }], price: { mode: "dynamic", currency: "USD", min: "17.99", max: "70.00" } },
          responses: { "200": { description: "Payment verified and order queued after settlement" }, "402": { description: "x402 payment required" }, "409": { description: "Duplicate client_request_id" } },
        },
      },
      "/api/orders/{orderId}": {
        get: {
          summary: "Order status (no personal data)",
          parameters: [{ name: "orderId", in: "path", required: true, schema: { type: "string" } }],
          responses: { "200": { description: "Order status" }, "404": { description: "Not found" } },
        },
      },
    },
  }),
);

app.notFound((c) => c.json({ error: "not_found" }, 404));
app.onError((err, c) => {
  console.error("unhandled error", String(err?.message || err));
  return c.json({ error: "internal_error" }, 500);
});

export default app;
