import { env } from '../config/env.js';

const TIMEOUT_MS = 15_000;

// A small client for the Razorpay API, fetch over HTTPS, no SDK. Called with a café's own keys
// for its customers' orders (that money goes to the café; ScanServe never holds it), and with
// ScanServe's own keys for cafés paying their plan (billing.service.js).
async function call(keys, method, path, body) {
  const auth = Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString('base64');
  let response;
  try {
    response = await fetch(`${env.RAZORPAY_API_URL}${path}`, {
      method,
      headers: {
        authorization: `Basic ${auth}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw Object.assign(new Error('Razorpay could not be reached'), { status: 0 });
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    // Razorpay's own reason, never the keys.
    const reason = String(data?.error?.description ?? '').slice(0, 200);
    throw Object.assign(new Error(`Razorpay refused (HTTP ${response.status}) ${reason}`.trim()), {
      status: response.status,
    });
  }
  return data;
}

// Keys work if Razorpay accepts them for a harmless read.
export async function checkKeys(keys) {
  await call(keys, 'GET', '/payments?count=1');
}

// A Razorpay-hosted payment page (UPI, cards, net banking, wallets). customer (optional):
// { name, email } to fill in Razorpay's form; Razorpay is told not to send the link itself.
export function createPaymentLink(
  keys,
  { amountPaise, referenceId, description, callbackUrl, expireBy, customer },
) {
  return call(keys, 'POST', '/payment_links', {
    amount: amountPaise,
    currency: 'INR',
    accept_partial: false,
    reference_id: referenceId,
    description,
    expire_by: expireBy,
    ...(customer ? { customer } : {}),
    notify: { sms: false, email: false },
    reminder_enable: false,
    callback_url: callbackUrl,
    callback_method: 'get',
  });
}

export function fetchPaymentLink(keys, linkId) {
  return call(keys, 'GET', `/payment_links/${encodeURIComponent(linkId)}`);
}
