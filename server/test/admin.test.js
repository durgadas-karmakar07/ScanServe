import assert from 'node:assert/strict';
import { test } from 'node:test';
import { useApi } from './helpers.js';

const ADMIN_EMAIL = `admin-${Math.random().toString(36).slice(2, 8)}@example.com`;
const api = useApi({ ADMIN_EMAILS: ADMIN_EMAIL });

test('only ADMIN_EMAILS accounts reach the admin API; others get 404', async () => {
  const admin = await api.makeCafe('adm', ADMIN_EMAIL);
  const owner = await api.makeCafe('own');
  assert.equal((await api.call('/api/admin/cafes', { token: owner.token })).status, 404);
  const list = await api.call('/api/admin/cafes', { token: admin.token });
  assert.equal(list.status, 200);
  assert.ok(list.data.cafes.some((cafe) => cafe.id === owner.restaurant.id));
  assert.ok(!JSON.stringify(list.data).includes('passwordHash'));
});

test('a paused or ended plan stops orders; more days start them again', async () => {
  const admin = await api.makeCafe('adm2', `2${ADMIN_EMAIL}`);
  const owner = await api.makeCafe('own2');
  // The second admin email is not in ADMIN_EMAILS: still refused.
  assert.equal((await api.call('/api/admin/cafes', { token: admin.token })).status, 404);

  const realAdmin = await api.call('/api/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: 'testpass11' },
  });
  const token = realAdmin.data.token;
  const device = await api.newDevice();
  const patch = (body) =>
    api.call(`/api/admin/cafes/${owner.restaurant.id}`, { method: 'PATCH', token, body });

  await patch({ isSuspended: true });
  assert.equal((await api.placeOrder(owner, device)).data.error.code, 'NOT_ACCEPTING_ORDERS');
  const menu = await api.call(`/api/public/${owner.slug}/menu`);
  assert.equal(menu.data.restaurant.isAcceptingOrders, false);
  assert.ok(!('plan' in menu.data.restaurant), 'customers never see plan details');

  await patch({ isSuspended: false });
  const { Restaurant } = api.models();
  await Restaurant.updateOne(
    { _id: owner.restaurant.id },
    { $set: { planEndsAt: new Date(Date.now() - 1000) } },
  );
  assert.equal((await api.placeOrder(owner, device)).status, 409);
  const extended = await patch({ addDays: 30 });
  const daysLeft = (new Date(extended.data.cafe.plan.endsAt) - Date.now()) / 86_400_000;
  assert.ok(daysLeft > 29.9 && daysLeft <= 30);
  assert.equal((await api.placeOrder(owner, device)).status, 201);
});

test('password reset needs the admin password and logs the owner out', async () => {
  const admin = await api.call('/api/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: 'testpass11' },
  });
  const owner = await api.makeCafe('own3');
  const url = `/api/admin/cafes/${owner.restaurant.id}/reset-password`;
  const wrong = await api.call(url, {
    method: 'POST',
    token: admin.data.token,
    body: { adminPassword: 'wrong' },
  });
  assert.equal(wrong.status, 400);

  const reset = await api.call(url, {
    method: 'POST',
    token: admin.data.token,
    body: { adminPassword: 'testpass11' },
  });
  assert.equal(reset.status, 200);
  assert.equal(reset.headers.get('cache-control'), 'no-store');
  assert.equal((await api.call('/api/auth/me', { token: owner.token })).status, 401);
  const login = await api.call('/api/auth/login', {
    method: 'POST',
    body: { email: owner.email, password: reset.data.temporaryPassword },
  });
  assert.equal(login.data.staff.hasTemporaryPassword, true);
});
