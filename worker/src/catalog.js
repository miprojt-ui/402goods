// 402 Goods catalog, pricing and artwork mapping.
// Supplier: StablePrint (stableprint.dev) -> Prodigi print-on-demand network.

export const DESIGNS = [
  {
    id: "402",
    name: "402 Payment Required",
    tagline: "HTTP 402, but make it wearable.",
    description:
      "A paywall poster for your chest: huge 402, PAYMENT REQUIRED, a barcode and the USDC-on-Base footer. Clean, loud, zero fluff.",
  },
  {
    id: "ship-it",
    name: "Ship It",
    tagline: "Payment settled. Production started.",
    description:
      "A shipping label from your agent to the real world: SHIP IT, PAID IN USDC ON BASE, shipped worldwide. For builders who measure progress in deploys and parcels.",
  },
  {
    id: "human-loop",
    name: "Human in the Loop",
    tagline: "Automate the rest.",
    description:
      "A circular seal for useful agents: HUMAN IN THE LOOP on the ring, the loop arrow in the middle, AUTOMATE THE REST on the bottom. Keep the human, ship the rest.",
  },
  {
    id: "pipeline",
    name: "Prompt → Pay → Print → Ship",
    tagline: "Four steps. No cart.",
    description:
      "The whole agent-commerce pipeline on one print, numbered 01 to 04: PROMPT, PAY IN USDC, PRINT ON DEMAND, SHIP WORLDWIDE. No cart, no account, no card.",
  },
];

export const DESIGN_IDS = DESIGNS.map((d) => d.id);

// StablePrint (Prodigi) products. All prices are all-in supplier quotes in USD.
export const PRODUCTS = {
  tee: {
    id: "tee",
    name: "Staple Tee",
    shortName: "Tee",
    subtitle: "Bella+Canvas 3001 · unisex · 100% cotton",
    supplierSku: "GLOBAL-TEE-BC-3001",
    printAreas: ["front"],
    artworkKind: "garment",
    colors: [
      { id: "black", name: "Black", ink: "white", mockup: "black" },
      { id: "white", name: "White", ink: "black", mockup: "white" },
    ],
    sizes: ["s", "m", "l", "xl", "2xl"],
    sizeLabels: { s: "S", m: "M", l: "L", xl: "XL", "2xl": "2XL" },
    maxSupplierCost: 42,
    colorNote: "Black & white · sizes S–2XL",
  },
  hoodie: {
    id: "hoodie",
    name: "Heavyweight Hoodie",
    shortName: "Hoodie",
    subtitle: "AWDis JH001 · relaxed fit · kangaroo pocket",
    supplierSku: "GLOBAL-HOOD-AWD-JH001",
    printAreas: ["front"],
    artworkKind: "garment-square",
    colors: [
      { id: "black", name: "Black", ink: "white", mockup: "black" },
      { id: "arctic white", name: "Arctic White", ink: "black", mockup: "arctic-white" },
    ],
    sizes: ["s", "m", "l", "xl", "2xl"],
    sizeLabels: { s: "S", m: "M", l: "L", xl: "XL", "2xl": "2XL" },
    maxSupplierCost: 55,
    colorNote: "Black & arctic white · sizes S–2XL",
  },
  "womens-hoodie": {
    id: "womens-hoodie",
    name: "Women's Hoodie",
    shortName: "Women's Hoodie",
    subtitle: "AWDis JH001F · women's fit · drawstring hood",
    supplierSku: "HOOD-AWD-JH001F",
    printAreas: ["front"],
    artworkKind: "garment-square",
    colors: [
      { id: "black", name: "Black", ink: "white", mockup: "black" },
      { id: "arctic white", name: "Arctic White", ink: "black", mockup: "arctic-white" },
    ],
    sizes: ["s", "m", "l", "xl", "2xl"],
    sizeLabels: { s: "S", m: "M", l: "L", xl: "XL", "2xl": "2XL" },
    maxSupplierCost: 70,
    colorNote: "Black & arctic white · women's fit · sizes S–2XL",
  },
  sweatshirt: {
    id: "sweatshirt",
    name: "Crew Sweatshirt",
    shortName: "Sweatshirt",
    subtitle: "AWDis JH030 · unisex · 80% cotton / 20% polyester",
    supplierSku: "GLOBAL-SWEAT-AWD-JH030",
    printAreas: ["front"],
    artworkKind: "garment-tall",
    colors: [
      { id: "black", name: "Black", ink: "white", mockup: "black" },
      { id: "arctic white", name: "Arctic White", ink: "black", mockup: "arctic-white" },
    ],
    sizes: ["s", "m", "l", "xl", "2xl"],
    sizeLabels: { s: "S", m: "M", l: "L", xl: "XL", "2xl": "2XL" },
    maxSupplierCost: 55,
    colorNote: "Black & arctic white · sizes S–2XL",
  },
  tumbler: {
    id: "tumbler",
    name: "20 oz Tumbler",
    shortName: "Tumbler",
    subtitle: "20 oz copper insulated tumbler · wrap print",
    supplierSku: "H-TUMBLER-20OZ",
    printAreas: ["default"],
    artworkKind: "tumbler",
    colors: [
      { id: "black", name: "Black", ink: "white", mockup: "black" },
      { id: "white", name: "White", ink: "black", mockup: "white" },
    ],
    sizes: ["600ml / 20oz"],
    sizeLabels: { "600ml / 20oz": "20 oz" },
    maxSupplierCost: 45,
    colorNote: "Black & white · 20 oz",
  },
  bottle: {
    id: "bottle",
    name: "22 oz Water Bottle",
    shortName: "Bottle",
    subtitle: "22 oz copper insulated water bottle · wrap print",
    supplierSku: "650ML-WATER-BOTTLE",
    printAreas: ["default"],
    artworkKind: "bottle",
    colors: [
      { id: "black", name: "Black", ink: "white", mockup: "black" },
      { id: "white", name: "White", ink: "black", mockup: "white" },
    ],
    sizes: ["650ml / 22oz"],
    sizeLabels: { "650ml / 22oz": "22 oz" },
    maxSupplierCost: 50,
    colorNote: "Black & white · 22 oz",
  },
  poster: {
    id: "poster",
    name: "24×24 Poster",
    shortName: "Poster",
    subtitle: "Budget poster · 24×24 in · matte paper",
    supplierSku: "GLOBAL-BLP-24X24",
    printAreas: ["default"],
    artworkKind: "poster",
    colors: [{ id: "default", name: "Print", ink: "poster", mockup: "poster" }],
    sizes: ["one"],
    sizeLabels: { one: "24×24 in" },
    maxSupplierCost: 35,
    colorNote: "24×24 in · ships rolled",
  },
};

export const PRODUCT_IDS = Object.keys(PRODUCTS);

export const COUNTRIES = [
  "US", "CA", "MX", "GB", "IE", "DE", "FR", "ES", "IT", "NL", "BE", "AT", "PT",
  "SE", "DK", "NO", "FI", "PL", "CZ", "AU", "NZ", "JP", "SG", "BR", "AR", "CL",
  "CO", "PE", "IN", "ZA", "AE", "CH",
];

export function normalizeCountry(value) {
  const c = String(value || "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) ? c : null;
}

export function normalizeProduct(value) {
  const p = String(value || "").trim().toLowerCase();
  return PRODUCTS[p] ? p : null;
}

export function normalizeDesign(value) {
  const d = String(value || "").trim().toLowerCase();
  return DESIGN_IDS.includes(d) ? d : null;
}

export function normalizeOption(productId, value) {
  const p = PRODUCTS[productId];
  if (!p) return null;
  const v = String(value || "").trim().toLowerCase();
  const allowed = productId === "poster" ? ["default"] : p.sizes;
  return allowed.includes(v) ? v : null;
}

export function resolveColor(productId, value) {
  const p = PRODUCTS[productId];
  if (!p) return null;
  if (productId === "poster") return p.colors[0];
  const v = String(value || "").trim().toLowerCase();
  return p.colors.find((c) => c.id === v) || null;
}

export function resolveSize(productId, value) {
  const p = PRODUCTS[productId];
  if (!p) return null;
  if (productId === "poster") return "one";
  const v = String(value || "").trim().toLowerCase();
  return p.sizes.includes(v) ? v : null;
}

export function artworkFile(designId, productId, color) {
  const product = PRODUCTS[productId];
  if (!product) throw new Error(`unknown product ${productId}`);
  const kind = product.artworkKind;
  if (kind === "poster") return `${designId}-poster.png`;
  const ink = color?.ink === "black" ? "black" : "white";
  if (kind === "garment") return `${designId}-${ink}.png`;
  if (kind === "garment-square") return `${designId}-square-${ink}.png`;
  if (kind === "garment-tall") return `${designId}-sweat-${ink}.png`;
  if (kind === "garment-zip") return `${designId}-zip-${ink}.png`;
  if (kind === "tumbler") return `${designId}-tumbler-${ink}.png`;
  if (kind === "bottle") return `${designId}-bottle-${ink}.png`;
  throw new Error(`unknown artwork kind ${kind}`);
}

export function artworkUrl(designId, productId, color) {
  const base = (process.env.PUBLIC_SITE_URL || "https://miprojt-ui.github.io/402goods").replace(/\/$/, "");
  return `${base}/designs/${artworkFile(designId, productId, color)}`;
}

// Retail pricing: supplier all-in cost + max($8, 30% of cost), rounded up to .99.
// Dynamic supplier quotes keep shipping and taxes/regional reserves inside the price.
export function retailPrice(supplierCost) {
  const cost = Number(supplierCost);
  if (!Number.isFinite(cost) || cost <= 0) throw new Error("invalid supplier cost");
  const raw = cost + Math.max(8, cost * 0.3);
  const floored = Math.floor(Number(raw.toFixed(2)));
  return Number((floored + 0.99).toFixed(2));
}

export function publicCatalog() {
  return {
    brand: "402 Goods",
    tagline: "Print-on-demand merch for the agent economy.",
    payment: { network: "eip155:8453", chain: "Base", asset: "USDC", protocol: "x402" },
    countries: COUNTRIES,
    designs: DESIGNS.map((d) => {
      const mockups = { poster: `assets/mockups/${d.id}-poster.png` };
      for (const pid of PRODUCT_IDS) {
        const p = PRODUCTS[pid];
        if (p.artworkKind === "poster") continue;
        for (const c of p.colors) mockups[`${pid}-${c.mockup}`] = `assets/mockups/${d.id}-${pid}-${c.mockup}.png`;
      }
      return { ...d, mockups };
    }),
    products: PRODUCT_IDS.map((id) => {
      const p = PRODUCTS[id];
      return {
        id: p.id,
        name: p.name,
        shortName: p.shortName,
        subtitle: p.subtitle,
        colors: p.colors.map((c) => ({ id: c.id, name: c.name, ink: c.ink, mockup: c.mockup })),
        sizes: p.sizes.map((s) => ({ id: s, label: p.sizeLabels[s] || s.toUpperCase() })),
        colorNote: p.colorNote,
      };
    }),
    pricing: {
      currency: "USD",
      note: "Every price is all-in: production, shipping and any regional reserve. Quoted live for your destination. No cart, no account.",
      method: "supplier cost + max($8, 30%), rounded up to .99",
    },
    fulfillment: "Printed and shipped by Prodigi via StablePrint. Made to order; allow 2–7 business days production plus shipping.",
  };
}
