import assert from 'node:assert/strict';
import { test } from 'node:test';
import { useApi } from './helpers.js';

const api = useApi();
// Sign-ups are limited to 5 an hour per network, so this file makes at most 5 cafés.
let firstCafe;

test('the server sets prices; a price sent by the phone is refused', async () => {
  const cafe = await api.makeCafe('ord');
  firstCafe = cafe;
  const device = await api.newDevice();
  const tampered = await api.placeOrder(cafe, device, [
    { menuItemId: cafe.dishId, qty: 1, price: 1 },
  ]);
  assert.equal(tampered.status, 400);
  const order = await api.placeOrder(cafe, device);
  assert.equal(order.status, 201);
  assert.equal(order.data.order.total, 100);
});

test('order → ready → customer pays → owner checks the payment', async () => {
  const cafe = await api.makeCafe('ordp');
  const device = await api.newDevice();
  const { id } = (await api.placeOrder(cafe, device)).data.order;

  const early = await api.call(`/api/public/orders/${id}/paid`, {
    method: 'POST',
    deviceId: device,
    body: { method: 'upi' },
  });
  assert.equal(early.status, 409, 'cannot pay before the food is ready');

  await api.call(`/api/orders/${id}/ready`, { method: 'PATCH', token: cafe.token });
  const paid = await api.call(`/api/public/orders/${id}/paid`, {
    method: 'POST',
    deviceId: device,
    body: { method: 'upi' },
  });
  assert.equal(paid.data.order.status, 'paid');

  const toCheck = await api.call('/api/orders?status=paid&check=pending', { token: cafe.token });
  assert.equal(toCheck.data.count, 1);
  const missing = await api.call(`/api/orders/${id}/payment-check`, {
    method: 'PATCH',
    token: cafe.token,
    body: { result: 'missing' },
  });
  assert.equal(missing.data.order.paymentCheck, 'missing');
  let summary = (await api.call('/api/orders/summary', { token: cafe.token })).data;
  assert.equal(summary.open.missingAmount, 100);
  assert.equal(summary.today.paidAmount, 0, 'money not received is not counted');

  await api.call(`/api/orders/${id}/payment-check`, {
    method: 'PATCH',
    token: cafe.token,
    body: { result: 'received' },
  });
  summary = (await api.call('/api/orders/summary', { token: cafe.token })).data;
  assert.equal(summary.today.paidAmount, 100);
  assert.equal(summary.open.missingCount, 0);
});

test('another café or another phone gets 404, never someone else’s order', async () => {
  const cafe = await api.makeCafe('ordx');
  const other = await api.makeCafe('ordy');
  const device = await api.newDevice();
  const stranger = await api.newDevice();
  const { id } = (await api.placeOrder(cafe, device)).data.order;
  assert.equal(
    (await api.call(`/api/orders/${id}/ready`, { method: 'PATCH', token: other.token })).status,
    404,
  );
  assert.equal((await api.call(`/api/public/orders/${id}`, { deviceId: stranger })).status, 404);
});

test('a blocked phone cannot order at that café, and can be unblocked', async () => {
  const cafe = await api.makeCafe('ordb');
  const device = await api.newDevice();
  const { id } = (await api.placeOrder(cafe, device)).data.order;
  const cancelled = await api.call(`/api/orders/${id}/cancel`, {
    method: 'PATCH',
    token: cafe.token,
    body: { blockPhone: true },
  });
  assert.equal(cancelled.data.order.status, 'cancelled');
  assert.equal((await api.placeOrder(cafe, device)).status, 403);

  const { phones } = (await api.call('/api/restaurant/blocked-phones', { token: cafe.token })).data;
  assert.equal(phones.length, 1);
  assert.ok(!JSON.stringify(phones).includes(device), 'the device id never reaches the owner');
  await api.call(`/api/restaurant/blocked-phones/${phones[0].id}`, {
    method: 'DELETE',
    token: cafe.token,
  });
  assert.equal((await api.placeOrder(cafe, device)).status, 201);
});

test('a sold-out dish cannot be ordered', async () => {
  const cafe = firstCafe;
  const device = await api.newDevice();
  await api.call(`/api/menu/${cafe.dishId}`, {
    method: 'PATCH',
    token: cafe.token,
    body: { isAvailable: false },
  });
  assert.equal((await api.placeOrder(cafe, device)).data.error.code, 'ITEM_UNAVAILABLE');
});
