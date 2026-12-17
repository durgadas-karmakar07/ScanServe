import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { useApi } from './helpers.js';

// A stand-in for Razorpay's API on this computer: it knows one made-up key pair (shaped like
// live keys, because only live keys are accepted), makes payment links and lets a test mark them
// paid. No real money or Razorpay account is involved.
const KEY_ID = 'rzp_live_StandInKey12345';
const KEY_SECRET = 'StandInSecretValue123456';
const links = new Map();
let created = 0;
const fakeRazorpay = http.createServer((req, res) => {
  const send = (status, body) =>
    res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  const expected = `Basic ${Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64')}`;
  if (req.headers.authorization !== expected) {
    return send(401, { error: { description: 'Authentication failed' } });
  }
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    if (req.method === 'GET' && req.url.startsWith('/v1/payments')) return send(200, { items: [] });
    if (req.method === 'POST' && req.url === '/v1/payment_links') {
      const input = JSON.parse(body);
      created += 1;
      const link = {
        id: `plink_test${created}`,
        short_url: `https://rzp.io/i/test${created}`,
        status: 'created',
        amount: input.amount,
        amount_paid: 0,
        reference_id: input.reference_id,
        callback_url: input.callback_url,
        payments: null,
      };
      links.set(link.id, link);
      return send(200, link);
    }
    const match = /^\/v1\/payment_links\/(plink_\w+)$/.exec(req.url);
    if (req.method === 'GET' && match && links.has(match[1])) return send(200, links.get(match[1]));
    return send(404, { error: { description: 'Not found' } });
  });
});
await new Promise((resolve) => fakeRazorpay.listen(0, resolve));

// What Razorpay does when the customer pays on the payment page.
const payLink = (linkId, amountPaid) => {
  const link = links.get(linkId);
  Object.assign(link, {
    status: 'paid',
    amount_paid: amountPaid ?? link.amount,
    payments: [{ payment_id: `pay_${linkId}`, status: 'captured', method: 'upi' }],
  });
};

const api = useApi({ RAZORPAY_API_URL: `http://localhost:${fakeRazorpay.address().port}/v1` });
test.after(() => fakeRazorpay.close());

const connect = (cafe, keySecret = KEY_SECRET) =>
  api.call('/api/restaurant/razorpay', {
    method: 'PUT',
    token: cafe.token,
    body: { keyId: KEY_ID, keySecret },
  });

async function readyOrder(cafe) {
  const device = await api.newDevice();
  const { id } = (await api.placeOrder(cafe, device)).data.order;
  await api.call(`/api/orders/${id}/ready`, { method: 'PATCH', token: cafe.token });
  return { id, device };
}

test('connecting checks the keys with Razorpay and never shows the secret again', async () => {
  const cafe = await api.makeCafe('rzp');
  const wrong = await connect(cafe, 'WrongSecretValue1234567');
  assert.equal(wrong.status, 400);
  assert.ok(wrong.data.error.fields.keySecret);

  // Test keys move no real money, so they are refused before Razorpay is asked.
  const testKeys = await api.call('/api/restaurant/razorpay', {
    method: 'PUT',
    token: cafe.token,
    body: { keyId: 'rzp_test_StandInKey12345', keySecret: KEY_SECRET },
  });
  assert.equal(testKeys.status, 400);
  assert.match(testKeys.data.error.fields.keyId, /live/);

  const ok = await connect(cafe);
  assert.equal(ok.status, 200);
  assert.deepEqual(
    { keyId: ok.data.restaurant.razorpay.keyId, mode: ok.data.restaurant.razorpay.mode },
    { keyId: KEY_ID, mode: 'live' },
  );
  const me = await api.call('/api/auth/me', { token: cafe.token });
  assert.ok(!JSON.stringify(me.data).includes(KEY_SECRET), 'the secret never leaves the server');

  const { Restaurant } = api.models();
  const stored = await Restaurant.findById(cafe.restaurant.id).select('+razorpay.keySecretSealed');
  assert.match(stored.razorpay.keySecretSealed, /^v1\./, 'stored sealed');
  assert.ok(!stored.razorpay.keySecretSealed.includes(KEY_SECRET));
});

test('Pay online: Razorpay confirms the payment and the order is paid by itself', async () => {
  const cafe = await api.makeCafe('rzpp');
  await connect(cafe);
  const { id, device } = await readyOrder(cafe);

  const page = await api.call(`/api/public/orders/${id}`, { deviceId: device });
  assert.equal(page.data.restaurant.canPayOnline, true);

  const start = await api.call(`/api/public/orders/${id}/pay-online`, {
    method: 'POST',
    deviceId: device,
  });
  assert.equal(start.status, 200);
  assert.match(start.data.url, /^https:\/\/rzp\.io\//);
  const again = await api.call(`/api/public/orders/${id}/pay-online`, {
    method: 'POST',
    deviceId: device,
  });
  assert.equal(again.data.url, start.data.url, 'the same page is used again, not a new one');

  const link = [...links.values()].find((item) => item.short_url === start.data.url);
  assert.equal(link.amount, 10000, 'the amount comes from the server: ₹100 = 10000 paise');
  assert.match(link.callback_url, new RegExp(`/m/${cafe.slug}/order/${id}$`));

  const check = (who) =>
    api.call(
      who === 'owner' ? `/api/orders/${id}/check-online` : `/api/public/orders/${id}/check-online`,
      who === 'owner'
        ? { method: 'POST', token: cafe.token }
        : { method: 'POST', deviceId: device },
    );
  assert.equal((await check('customer')).data.isPaid, false, 'not paid yet');

  payLink(link.id);
  const paid = await check('customer');
  assert.equal(paid.data.isPaid, true);
  assert.equal(paid.data.order.status, 'paid');
  assert.equal(paid.data.order.paymentMethod, 'online');

  const summary = (await api.call('/api/orders/summary', { token: cafe.token })).data;
  assert.equal(summary.today.onlineAmount, 100);
  assert.equal(summary.today.paidAmount, 100);
  assert.equal(summary.open.toCheckCount, 0, 'Razorpay payments need no owner check');
  assert.equal((await check('owner')).data.isPaid, true);
});

test('a payment smaller than the bill does not count', async () => {
  const cafe = await api.makeCafe('rzps');
  await connect(cafe);
  const { id, device } = await readyOrder(cafe);
  const start = await api.call(`/api/public/orders/${id}/pay-online`, {
    method: 'POST',
    deviceId: device,
  });
  const link = [...links.values()].find((item) => item.short_url === start.data.url);
  payLink(link.id, 100);
  const check = await api.call(`/api/public/orders/${id}/check-online`, {
    method: 'POST',
    deviceId: device,
  });
  assert.equal(check.data.isPaid, false);
  assert.equal(check.data.order.status, 'ready');
});

test('Pay online only when ready, only when the café offers it, only for this phone', async () => {
  const cafe = await api.makeCafe('rzpr');
  const device = await api.newDevice();
  const { id } = (await api.placeOrder(cafe, device)).data.order;
  const payOnline = (deviceId = device) =>
    api.call(`/api/public/orders/${id}/pay-online`, { method: 'POST', deviceId });

  assert.equal((await payOnline()).data.error.code, 'NOT_READY');
  await api.call(`/api/orders/${id}/ready`, { method: 'PATCH', token: cafe.token });
  assert.equal((await payOnline()).data.error.code, 'ONLINE_PAYMENT_OFF', 'not connected');

  await connect(cafe);
  await api.call('/api/restaurant/razorpay', {
    method: 'PATCH',
    token: cafe.token,
    body: { isEnabled: false },
  });
  assert.equal((await payOnline()).data.error.code, 'ONLINE_PAYMENT_OFF', 'switched off');

  assert.equal((await payOnline(await api.newDevice())).status, 404, 'another phone');
  const off = await api.call('/api/restaurant/razorpay', { method: 'DELETE', token: cafe.token });
  assert.equal(off.data.restaurant.razorpay, null);
});
