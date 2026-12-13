import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as webpush from 'web-push';
import { useApi } from './helpers.js';

const keys = webpush.generateVAPIDKeys();
const api = useApi({ VAPID_PUBLIC_KEY: keys.publicKey, VAPID_PRIVATE_KEY: keys.privateKey });

// What a browser sends; the push service address must be a real one (not called in these tests).
const subscription = (endpoint) => ({
  endpoint,
  keys: {
    p256dh:
      'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
    auth: 'tBHItJI5svbpez7KI4CCXg',
  },
});
const FCM = 'https://fcm.googleapis.com/fcm/send/test-endpoint-';

test('owners get the public key; visitors do not', async () => {
  const cafe = await api.makeCafe('push');
  const res = await api.call('/api/push/public-key', { token: cafe.token });
  assert.equal(res.status, 200);
  assert.equal(res.data.publicKey, keys.publicKey);
  assert.equal((await api.call('/api/push/public-key')).status, 401);
});

test('only real browser push services are accepted', async () => {
  const cafe = await api.makeCafe('pushh');
  const save = (endpoint) =>
    api.call('/api/push/subscriptions', {
      method: 'POST',
      token: cafe.token,
      body: subscription(endpoint),
    });
  for (const bad of [
    'https://evil.example.com/push',
    'http://fcm.googleapis.com/fcm/send/x',
    'https://fcm.googleapis.com:8443/fcm/send/x',
    'https://169.254.169.254/latest',
    'https://fcm.googleapis.com.evil.example.com/x',
  ]) {
    assert.equal((await save(bad)).status, 400, bad);
  }
  assert.equal((await save(`${FCM}ok`)).status, 204);
  const extra = { ...subscription(`${FCM}x`), expirationTime: null };
  const unknownField = await api.call('/api/push/subscriptions', {
    method: 'POST',
    token: cafe.token,
    body: extra,
  });
  assert.equal(unknownField.status, 400, 'only endpoint and keys');
});

test('turning alerts off forgets the browser; test alerts need alerts on', async () => {
  const cafe = await api.makeCafe('pusho');
  const endpoint = `${FCM}off-${Date.now()}`;
  await api.call('/api/push/subscriptions', {
    method: 'POST',
    token: cafe.token,
    body: subscription(endpoint),
  });
  const { PushSubscription } = await import('../src/models/PushSubscription.js');
  assert.ok(await PushSubscription.exists({ endpoint }));

  const off = await api.call('/api/push/subscriptions', {
    method: 'DELETE',
    token: cafe.token,
    body: { endpoint },
  });
  assert.equal(off.status, 204);
  assert.equal(await PushSubscription.exists({ endpoint }), null);

  const testAlert = await api.call('/api/push/test', {
    method: 'POST',
    token: cafe.token,
    body: { endpoint },
  });
  assert.equal(testAlert.status, 404);
});
