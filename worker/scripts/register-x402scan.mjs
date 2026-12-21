import fs from 'node:fs';
import { privateKeyToAccount } from 'viem/accounts';
import { createSIWxPayload, encodeSIWxHeader } from '@x402/extensions/sign-in-with-x';

const ORIGIN = process.env.ORIGIN || 'https://merch402-api.x402-crypto-price.workers.dev';
const REGISTRY = 'https://www.x402scan.com/api/x402/registry/register-origin';
const wallet = JSON.parse(fs.readFileSync('/home/wn/agente-ingresos/wallet/wallet.json', 'utf8'));
const signer = privateKeyToAccount(wallet.privateKey);

function sanitize(value) {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !/private|signature|secret|seed|authorization|header/i.test(key))
        .map(([key, item]) => [key, sanitize(item)]),
    );
  }
  if (typeof value === 'string') return value.replace(/[\w.+-]+@[\w.-]+/g, '[email]');
  return value;
}

const response = await fetch(REGISTRY, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ origin: ORIGIN }),
});
const firstText = await response.text();
if (response.status !== 402) {
  console.log(JSON.stringify({ step: 'challenge', status: response.status, body: sanitize(firstText.slice(0, 800)) }, null, 2));
  process.exit(response.ok ? 0 : 1);
}
let paymentRequired;
try { paymentRequired = JSON.parse(firstText); } catch (_) { paymentRequired = null; }
const headerVal = response.headers.get('payment-required');
if (!paymentRequired && headerVal) paymentRequired = JSON.parse(Buffer.from(headerVal, 'base64').toString('utf8'));
const extension = paymentRequired?.extensions?.['sign-in-with-x'];
const chain = extension?.supportedChains?.find((item) => item.type === 'eip191');
if (!extension || !chain) throw new Error('No SIWX eip191 challenge returned');
const payload = await createSIWxPayload({ ...extension.info, chainId: chain.chainId, type: chain.type }, signer, response.url);
const registered = await fetch(REGISTRY, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'SIGN-IN-WITH-X': encodeSIWxHeader(payload) },
  body: JSON.stringify({ origin: ORIGIN }),
});
const text = await registered.text();
let result; try { result = JSON.parse(text); } catch { result = { message: text.slice(0, 800) }; }
console.log(JSON.stringify({ step: 'register', status: registered.status, ...sanitize(result) }, null, 2));
if (!registered.ok) process.exit(1);
