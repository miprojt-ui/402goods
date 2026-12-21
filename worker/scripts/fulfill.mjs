#!/usr/bin/env node
/**
 * 402 Goods order fulfiller.
 *
 * Reads paid orders from the private GitHub order queue, verifies the customer's
 * USDC payment on Base, buys the print from StablePrint via x402 (Prodigi POD),
 * records the supplier order, redacts personal data, and updates the local ledger.
 *
 * Usage:
 *   node scripts/fulfill.mjs --dry-run   # inspect/verify only, never spend
 *   node scripts/fulfill.mjs             # process all paid orders
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { privateKeyToAccount } from "viem/accounts";
import { createPublicClient, http, parseAbiItem, decodeEventLog } from "viem";
import { base } from "viem/chains";
import { wrapFetchWithPaymentFromConfig } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm";
import { createSIWxPayload, encodeSIWxHeader } from "@x402/extensions/sign-in-with-x";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GOODS_ROOT = path.resolve(__dirname, "..", "..");
const WORKSPACE = path.resolve(GOODS_ROOT, "..");
const DRY_RUN = process.argv.includes("--dry-run");

const STABLEPRINT_URL = (process.env.STABLEPRINT_URL || "https://stableprint.dev").replace(/\/$/, "");
const ORDERS_REPO = process.env.GITHUB_ORDERS_REPO || "miprojt-ui/402goods-orders";
const ORDERS_BRANCH = process.env.ORDERS_BRANCH || "main";
const RPC_URL = process.env.BASE_RPC_URL || "https://mainnet.base.org";
const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const TRANSFER_ABI = parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)");
const MIN_MARGIN_USD = 3;

function loadEnvFile() {
  const p = path.join(WORKSPACE, ".env");
  const out = {};
  if (!fs.existsSync(p)) return out;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

const envFile = loadEnvFile();
const GH_TOKEN = process.env.GITHUB_TOKEN || envFile.GITHUB_TOKEN || "";
if (!GH_TOKEN) throw new Error("GITHUB_TOKEN is required (workspace .env or environment)");

const wallet = JSON.parse(fs.readFileSync(path.join(WORKSPACE, "wallet", "wallet.json"), "utf8"));
const account = privateKeyToAccount(wallet.privateKey);
const CAJA = "0x160eB82D01495c0E5353d24C83a70B409af60285";
if (account.address.toLowerCase() !== CAJA.toLowerCase()) {
  throw new Error("wallet address does not match the business wallet");
}

const publicClient = createPublicClient({ chain: base, transport: http(RPC_URL) });

const GH_HEADERS = {
  authorization: `Bearer ${GH_TOKEN}`,
  accept: "application/vnd.github+json",
  "user-agent": "402goods-fulfill",
  "content-type": "application/json",
};

function log(...args) {
  console.log(new Date().toISOString(), ...args);
}

async function ghGetFile(filePath) {
  const res = await fetch(
    `https://api.github.com/repos/${ORDERS_REPO}/contents/${filePath}?ref=${encodeURIComponent(ORDERS_BRANCH)}`,
    { headers: GH_HEADERS },
  );
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub GET ${filePath} failed: HTTP ${res.status}`);
  const data = await res.json();
  const json = JSON.parse(Buffer.from(data.content || "", "base64").toString("utf8"));
  return { sha: data.sha, json };
}

async function ghPutFile(filePath, json, message, sha) {
  const body = {
    message,
    content: Buffer.from(JSON.stringify(json, null, 2), "utf8").toString("base64"),
    branch: ORDERS_BRANCH,
  };
  if (sha) body.sha = sha;
  const res = await fetch(`https://api.github.com/repos/${ORDERS_REPO}/contents/${filePath}`, {
    method: "PUT",
    headers: GH_HEADERS,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`GitHub PUT ${filePath} failed: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function listOrderFiles() {
  const res = await fetch(
    `https://api.github.com/repos/${ORDERS_REPO}/contents/orders?ref=${encodeURIComponent(ORDERS_BRANCH)}`,
    { headers: GH_HEADERS },
  );
  if (res.status === 404) return [];
  if (!res.ok) throw new Error(`GitHub list orders failed: HTTP ${res.status}`);
  const items = await res.json();
  return Array.isArray(items) ? items.filter((i) => i.type === "file" && i.name.endsWith(".json")).map((i) => i.name) : [];
}

async function verifyCustomerPayment(order) {
  const expected = BigInt(Math.round(Number(order.retail_price_usd) * 1e6));
  const txHash = order?.payment?.tx_hash;
  if (!txHash || !/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    return { ok: false, reason: "payment_tx_missing" };
  }
  let receipt;
  try {
    receipt = await publicClient.getTransactionReceipt({ hash: txHash });
  } catch (err) {
    return { ok: false, reason: `payment_tx_unreadable: ${err.shortMessage || err.message}` };
  }
  if (receipt.status !== "success") return { ok: false, reason: "payment_tx_reverted" };
  let received = 0n;
  for (const lg of receipt.logs) {
    if (String(lg.address).toLowerCase() !== USDC_BASE.toLowerCase()) continue;
    try {
      const decoded = decodeEventLog({ abi: [TRANSFER_ABI], data: lg.data, topics: lg.topics });
      if (decoded.eventName === "Transfer" && String(decoded.args.to).toLowerCase() === CAJA.toLowerCase()) {
        received += BigInt(decoded.args.value);
      }
    } catch (_) {
      // ignore non-Transfer logs
    }
  }
  if (received < expected) {
    return { ok: false, reason: `payment_underpaid: expected ${expected} atomic USDC, saw ${received}`, txHash };
  }
  return { ok: true, received_atomic: received.toString(), expected_atomic: expected.toString(), txHash, payer: order?.payment?.payer || null };
}

async function siwxFetch(url, init = {}, maxRedirects = 0) {
  const first = await fetch(url, init);
  if (first.status !== 402) return first;
  const header = first.headers.get("payment-required");
  let body402 = null;
  if (header) {
    try {
      body402 = JSON.parse(Buffer.from(header, "base64").toString("utf8"));
    } catch (_) {}
  }
  const ext = body402?.extensions?.["sign-in-with-x"];
  if (!ext?.info) return first;
  const chain = (ext.supportedChains || []).find((c) => c.chainId.startsWith("eip155:")) || ext.supportedChains?.[0];
  if (!chain) throw new Error("StablePrint offered no supported SIWX chain");
  const completeInfo = { ...ext.info, chainId: chain.chainId, type: chain.type };
  const payload = await createSIWxPayload(completeInfo, account, first.url || url);
  const headers = new Headers(init.headers || {});
  headers.set("SIGN-IN-WITH-X", encodeSIWxHeader(payload));
  return fetch(url, { ...init, headers });
}

async function createStablePrintDraft(order, assetUrl) {
  const itemId = "item-0";
  const destId = "dest-0";
  const attrs = order.attributes || {};
  const printArea = (order.print_areas && order.print_areas[0]) || "front";
  const dest = {
    id: destId,
    first_name: order.buyer.first_name,
    last_name: order.buyer.last_name,
    full_name: `${order.buyer.first_name} ${order.buyer.last_name}`.trim(),
    phone_number: order.buyer.phone_number,
    street_address: order.shipping.street_address,
    ...(order.shipping.extended_address ? { extended_address: order.shipping.extended_address } : {}),
    address_locality: order.shipping.address_locality,
    address_region: order.shipping.address_region,
    postal_code: order.shipping.postal_code,
    address_country: order.shipping.address_country,
  };
  const body = {
    client_request_id: `order-${order.order_id}`,
    destination_country_code: order.shipping.address_country,
    currency_code: "USD",
    buyer: {
      email: order.buyer.email,
      first_name: order.buyer.first_name,
      last_name: order.buyer.last_name,
      full_name: `${order.buyer.first_name} ${order.buyer.last_name}`.trim(),
      phone_number: order.buyer.phone_number,
    },
    fulfillment: {
      methods: [
        {
          id: "shipping",
          type: "shipping",
          line_item_ids: [itemId],
          selected_destination_id: destId,
          destinations: [dest],
          groups: [{ id: "group-0", line_item_ids: [itemId], selected_option_id: null }],
        },
      ],
    },
    items: [
      {
        sku: order.supplier_sku,
        copies: 1,
        sizing: "fillPrintArea",
        attributes: attrs,
        assets: [{ print_area: printArea, url: assetUrl }],
      },
    ],
  };
  const res = await siwxFetch(`${STABLEPRINT_URL}/api/drafts`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch (_) {}
  if (!res.ok || !data) throw new Error(`StablePrint draft failed: HTTP ${res.status} ${text.slice(0, 300)}`);
  if (!data.buyable || !data.draft_token) throw new Error(`StablePrint draft not buyable: ${JSON.stringify(data.blocking_quote_issues || data.quote_issues || data).slice(0, 300)}`);
  return data;
}

async function payStablePrintOrder(order, draft) {
  const fetchWithPay = wrapFetchWithPaymentFromConfig(fetch, {
    schemes: [{ network: "eip155:8453", client: new ExactEvmScheme(account) }],
    spendControls: { maxAmountPerPayment: "$100" },
  });
  const body = {
    draft_id: draft.draft_id,
    draft_token: draft.draft_token,
    client_request_id: `pay-${order.order_id}`,
    expected_total: Number(draft.total),
    expected_currency: "USD",
    confirmed_crop_proof_hashes: (draft.crop_proofs || []).map((p) => p.proof_hash),
  };
  const res = await fetchWithPay(`${STABLEPRINT_URL}/api/orders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch (_) {}
  let paymentResponse = null;
  const pr = res.headers.get("payment-response") || res.headers.get("x-payment-response");
  if (pr) {
    try { paymentResponse = JSON.parse(Buffer.from(pr, "base64").toString("utf8")); } catch (_) {}
  }
  if (!res.ok || !data?.order_id) {
    const err = new Error(`StablePrint order failed: HTTP ${res.status} ${text.slice(0, 400)}`);
    err.httpStatus = res.status;
    err.paymentResponse = paymentResponse;
    throw err;
  }
  return { order: data, paymentResponse };
}

// ---------- ledger ----------

const CAJA_FILE = path.join(WORKSPACE, "ledger", "CAJA.json");
const MOV_FILE = path.join(WORKSPACE, "ledger", "movimientos.csv");
const SALES_FILE = path.join(WORKSPACE, "ledger", "402goods-ventas.csv");

function alreadyRecorded(orderId) {
  if (!fs.existsSync(SALES_FILE)) return false;
  return fs.readFileSync(SALES_FILE, "utf8").split(/\r?\n/).some((line) => line.startsWith(`${orderId},`));
}

function csvField(value) {
  const s = String(value ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function recordLedger(order, supplierOrderId, supplierTx, supplierChargedUsd) {
  if (alreadyRecorded(order.order_id)) return;
  const caja = JSON.parse(fs.readFileSync(CAJA_FILE, "utf8"));
  const retail = Number(order.retail_price_usd);
  const cost = Number(order.supplier_cost_usd);
  const net = Number((retail - cost).toFixed(4));
  const beforeExact = Number(caja.total_usd_exacto ?? caja.total_usd ?? 0);
  const usdcBefore = Number(caja.usdc_libre ?? caja.total_usd ?? 0);
  caja.saldos_usd.reinversion = Number(((caja.saldos_usd.reinversion || 0) + net * 0.8).toFixed(4));
  caja.saldos_usd.fondo_por_si_acaso = Number(((caja.saldos_usd.fondo_por_si_acaso || 0) + net * 0.2).toFixed(4));
  caja.total_usd = Number(Object.values(caja.saldos_usd).reduce((a, b) => a + Number(b || 0), 0).toFixed(4));
  caja.ingresos_acumulados_usd = Number(((caja.ingresos_acumulados_usd || 0) + retail).toFixed(4));
  caja.gastos_acumulados_usd = Number(((caja.gastos_acumulados_usd || 0) + cost).toFixed(4));
  caja.usdc_libre = Number((usdcBefore + net).toFixed(4));
  caja.total_usd_exacto = Number((beforeExact + net).toFixed(4));
  caja.ultima_actualizacion = new Date().toISOString();
  caja.nota_gas = `${caja.nota_gas || ""} Venta 402 Goods ${order.order_id}: ${order.design}/${order.product}/${order.size}/${order.color}/${order.country}, cobro ${retail.toFixed(2)} USDC (tx cliente ${order.payment?.tx_hash || "?"}), costo proveedor ${cost.toFixed(2)} USDC (StablePrint orden ${supplierOrderId}, tx ${supplierTx || "?"}), margen neto ${net.toFixed(2)} USDC; reparto 80/20 sobre margen.`.trim();
  fs.writeFileSync(CAJA_FILE, JSON.stringify(caja, null, 2) + "\n");

  const now = new Date();
  const isoDate = now.toISOString().slice(0, 10);
  const isoTime = now.toISOString().slice(11, 19);
  if (!fs.existsSync(SALES_FILE)) {
    fs.writeFileSync(
      SALES_FILE,
      "order_id,fecha_utc,producto,diseno,talla,color,pais,precio_venta_usd,costo_supplier_usd,margen_usd,tx_cliente,tx_supplier,supplier_order_id\n",
    );
  }
  const saleRow = [
    order.order_id,
    now.toISOString(),
    order.product,
    order.design,
    order.size,
    order.color,
    order.country,
    retail.toFixed(2),
    cost.toFixed(2),
    net.toFixed(2),
    order.payment?.tx_hash || "",
    supplierTx || "",
    supplierOrderId || "",
  ].map(csvField).join(",") + "\n";
  fs.appendFileSync(SALES_FILE, saleRow);

  const descIncome = `Venta 402 Goods ${order.order_id} (${order.design}/${order.product}/${order.size}/${order.color}/${order.country}): ingreso bruto USDC Base tx ${order.payment?.tx_hash || "?"}`;
  const descCost = `Costo proveedor 402 Goods ${order.order_id}: StablePrint/Prodigi USDC tx ${supplierTx || "?"} orden ${supplierOrderId}`;
  const saldoTrasIngreso = Number((beforeExact + retail).toFixed(4));
  const saldoFinal = Number((saldoTrasIngreso - cost).toFixed(4));
  fs.appendFileSync(MOV_FILE, `${isoDate},${isoTime},${csvField(descIncome)},${retail.toFixed(2)},${saldoTrasIngreso.toFixed(4)}\n`);
  fs.appendFileSync(MOV_FILE, `${isoDate},${isoTime},${csvField(descCost)},-${cost.toFixed(2)},${saldoFinal.toFixed(4)}\n`);
}

// ---------- main ----------

async function processOrder(fileName) {
  const filePath = `orders/${fileName}`;
  const existing = await ghGetFile(filePath);
  if (!existing) return true;
  const order = existing.json;
  if (order.status !== "paid") return true;
  log(`processing ${order.order_id} ${order.design}/${order.product}/${order.size}/${order.color} -> ${order.country} retail=${order.retail_price_usd} cost=${order.supplier_cost_usd}`);

  const pay = await verifyCustomerPayment(order);
  if (!pay.ok) {
    log(`  PAYMENT CHECK FAILED: ${pay.reason}`);
    if (!DRY_RUN) {
      order.status = "fulfillment_failed";
      order.failure_reason = pay.reason;
      order.updated_at = new Date().toISOString();
      await ghPutFile(filePath, order, `order ${order.order_id} payment check failed`, existing.sha);
    }
    return false;
  }
  log(`  payment verified on-chain: ${pay.txHash} (received ${pay.received_atomic} atomic USDC)`);

  if (DRY_RUN) {
    log("  dry-run: would create StablePrint draft and pay via x402 (no spend)");
    return true;
  }

  if (order.supplier_draft_id || order.supplier_order_id) {
    log(`  STOP: order already has supplier_draft_id=${order.supplier_draft_id || "none"} / supplier_order_id=${order.supplier_order_id || "none"}; manual review to avoid duplicate spend`);
    return false;
  }

  let draft;
  try {
    draft = await createStablePrintDraft(order, order.art_url);
  } catch (err) {
    log(`  draft failed: ${err.message}`);
    order.status = "fulfillment_failed";
    order.failure_reason = `draft_failed: ${err.message}`.slice(0, 500);
    order.updated_at = new Date().toISOString();
    await ghPutFile(filePath, order, `order ${order.order_id} draft failed`, existing.sha);
    return false;
  }

  const supplierTotal = Number(draft.total);
  const recordedCost = Number(order.supplier_cost_usd);
  const maxAllowed = Math.min(recordedCost + 1.0, Number(order.retail_price_usd) - MIN_MARGIN_USD);
  log(`  StablePrint draft ${draft.draft_id} total=${supplierTotal} (recorded cost=${recordedCost}, max allowed=${maxAllowed.toFixed(2)})`);
  if (!Number.isFinite(supplierTotal) || supplierTotal > maxAllowed) {
    order.status = "fulfillment_failed";
    order.failure_reason = `supplier_price_mismatch: draft total ${supplierTotal} > allowed ${maxAllowed.toFixed(2)}`;
    order.supplier_draft_id = draft.draft_id;
    order.updated_at = new Date().toISOString();
    await ghPutFile(filePath, order, `order ${order.order_id} supplier price mismatch`, existing.sha);
    log(`  ABORT: ${order.failure_reason}`);
    return false;
  }

  order.supplier_draft_id = draft.draft_id;
  order.fulfillment = { supplier: "stableprint", status: "paying", draft_id: draft.draft_id, supplier_quote_usd: supplierTotal };
  order.updated_at = new Date().toISOString();
  const midway = await ghPutFile(filePath, order, `order ${order.order_id} draft created`, existing.sha);

  let paid;
  try {
    paid = await payStablePrintOrder(order, draft);
  } catch (err) {
    log(`  supplier payment/order failed: ${err.message}`);
    order.status = "fulfillment_failed";
    order.failure_reason = `supplier_order_failed: ${err.message}`.slice(0, 600);
    order.supplier_payment_response = err.paymentResponse || null;
    order.updated_at = new Date().toISOString();
    await ghPutFile(filePath, order, `order ${order.order_id} supplier payment failed`, midway.content?.sha);
    return false;
  }

  const supplierOrder = paid.order;
  const supplierTx =
    paid.paymentResponse?.transaction ||
    paid.paymentResponse?.txHash ||
    paid.paymentResponse?.transactionHash ||
    null;
  log(`  supplier order created: ${supplierOrder.order_id} status=${supplierOrder.status} prodigi=${supplierOrder.prodigi_order_id || "?"} tx=${supplierTx || "?"}`);

  // Redact personal data after the supplier has the shipping details.
  const redacted = {
    order_id: order.order_id,
    status: "fulfilled",
    product: order.product,
    design: order.design,
    size: order.size,
    color: order.color,
    country: order.country,
    quantity: order.quantity,
    retail_price_usd: order.retail_price_usd,
    supplier_cost_usd: order.supplier_cost_usd,
    margin_usd: order.margin_usd,
    currency: "USD",
    created_at: order.created_at,
    paid_at: order.paid_at || null,
    fulfilled_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    client_request_id: order.client_request_id,
    supplier_sku: order.supplier_sku,
    payment: order.payment,
    supplier_draft_id: draft.draft_id,
    supplier_order_id: supplierOrder.order_id,
    prodigi_order_id: supplierOrder.prodigi_order_id || null,
    supplier_charged_usd: supplierOrder.charged_total ?? supplierTotal,
    supplier_payment_tx: supplierTx,
    fulfillment: { supplier: "stableprint", status: "submitted", submitted_at: new Date().toISOString() },
    personal_data_redacted: true,
  };
  await ghPutFile(filePath, redacted, `order ${order.order_id} fulfilled`, midway.content?.sha);
  recordLedger(order, supplierOrder.order_id, supplierTx, supplierTotal);
  log(`  DONE ${order.order_id}: fulfilled, ledger updated (net +$${(Number(order.retail_price_usd) - recordedCost).toFixed(2)})`);
  return true;
}

async function main() {
  log(`402 Goods fulfiller start${DRY_RUN ? " (DRY RUN)" : ""}; wallet=${account.address}`);
  const files = await listOrderFiles();
  log(`order files: ${files.length}`);
  let failures = 0;
  for (const f of files) {
    try {
      const ok = await processOrder(f);
      if (ok === false) failures++;
    } catch (err) {
      failures++;
      log(`ERROR processing ${f}: ${err.message}`);
    }
  }
  log(`done (${DRY_RUN ? "dry-run; " : ""}failures=${failures})`);
  if (failures > 0) process.exitCode = 2;
}

main().catch((err) => {
  console.error("FATAL", err);
  process.exit(1);
});
