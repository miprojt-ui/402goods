// Browser x402 checkout helper for 402 Goods.
// Bundled with esbuild into assets/checkout.bundle.js.
import { wrapFetchWithPaymentFromConfig } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm";
import { createWalletClient, custom } from "viem";
import { base } from "viem/chains";

const BASE_CHAIN_ID_HEX = "0x2105";

async function ensureBase(provider) {
  const current = String(await provider.request({ method: "eth_chainId" })).toLowerCase();
  if (current === BASE_CHAIN_ID_HEX) return;
  try {
    await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: BASE_CHAIN_ID_HEX }] });
  } catch (err) {
    if (err?.code === 4902 || err?.code === -32603) {
      await provider.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: BASE_CHAIN_ID_HEX,
            chainName: "Base",
            nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: ["https://mainnet.base.org"],
            blockExplorerUrls: ["https://basescan.org"],
          },
        ],
      });
    } else {
      throw err;
    }
  }
}

window.pay402 = async function pay402(url, init = {}) {
  const provider = window.ethereum;
  if (!provider) {
    const err = new Error("No EVM wallet found in this browser. Use an x402-capable wallet or the API.");
    err.code = "NO_WALLET";
    throw err;
  }
  await provider.request({ method: "eth_requestAccounts" });
  await ensureBase(provider);
  const walletClient = createWalletClient({ chain: base, transport: custom(provider) });
  const [address] = await walletClient.getAddresses();
  if (!address) throw new Error("Wallet did not return an account.");
  const signer = {
    address,
    signTypedData: (message) => walletClient.signTypedData({ account: address, ...message }),
  };
  const fetchWithPay = wrapFetchWithPaymentFromConfig(fetch, {
    schemes: [{ network: "eip155:8453", client: new ExactEvmScheme(signer) }],
    spendControls: { maxAmountPerPayment: "$100" },
  });
  const res = await fetchWithPay(url, init);
  const text = await res.text();
  let body = null;
  try {
    body = JSON.parse(text);
  } catch (_) {
    body = { raw: text.slice(0, 500) };
  }
  return { status: res.status, ok: res.ok, body, paymentResponse: res.headers.get("x-payment-response") };
};

window.hasEvmWallet = () => Boolean(window.ethereum);
