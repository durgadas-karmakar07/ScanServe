import assert from 'node:assert/strict';
import { test } from 'node:test';
import { useApi } from './helpers.js';

const api = useApi();

test('register gives a token, a 30-day trial and hides secrets', async () => {
  const cafe = await api.makeCafe('auth');
  const me = await api.call('/api/auth/me', { token: cafe.token });
  assert.equal(me.status, 200);
  assert.equal(me.data.staff.isAdmin, false);
  const daysLeft = (new Date(me.data.restaurant.plan.endsAt) - Date.now()) / 86_400_000;
  assert.ok(daysLeft > 29.9 && daysLeft <= 30, `trial days: ${daysLeft}`);
  assert.ok(!JSON.stringify(me.data).includes('passwordHash'));
  assert.ok(!JSON.stringify(me.data).includes('tokenVersion'));
});

test('login errors never say which part was wrong', async () => {
  const cafe = await api.makeCafe('authl');
  const wrongPassword = await api.call('/api/auth/login', {
    method: 'POST',
    body: { email: cafe.email, password: 'wrongpass1' },
  });
  const unknownEmail = await api.call('/api/auth/login', {
    method: 'POST',
    body: { email: 'nobody-here@example.com', password: 'wrongpass1' },
  });
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.equal(wrongPassword.data.error.message, unknownEmail.data.error.message);
});

test('tampered and unsigned tokens are refused', async () => {
  const cafe = await api.makeCafe('autht');
  const [header, payload] = cafe.token.split('.');
  assert.equal(
    (await api.call('/api/auth/me', { token: `${header}.${payload}.forged` })).status,
    401,
  );
  const none = Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url');
  assert.equal((await api.call('/api/auth/me', { token: `${none}.${payload}.` })).status, 401);
});

test('change password ends every other login and keeps this one', async () => {
  const cafe = await api.makeCafe('authp');
  const other = await api.call('/api/auth/login', {
    method: 'POST',
    body: { email: cafe.email, password: cafe.password },
  });
  const wrong = await api.call('/api/auth/change-password', {
    method: 'POST',
    token: cafe.token,
    body: { currentPassword: 'notmypass1', newPassword: 'newpass123' },
  });
  assert.equal(wrong.status, 400);
  assert.ok(wrong.data.error.fields.currentPassword);

  const changed = await api.call('/api/auth/change-password', {
    method: 'POST',
    token: cafe.token,
    body: { currentPassword: cafe.password, newPassword: 'newpass123' },
  });
  assert.equal(changed.status, 200);
  assert.equal((await api.call('/api/auth/me', { token: changed.data.token })).status, 200);
  assert.equal((await api.call('/api/auth/me', { token: cafe.token })).status, 401);
  assert.equal((await api.call('/api/auth/me', { token: other.data.token })).status, 401);
  const oldLogin = await api.call('/api/auth/login', {
    method: 'POST',
    body: { email: cafe.email, password: cafe.password },
  });
  assert.equal(oldLogin.status, 401);
});

test('unknown fields are refused', async () => {
  const res = await api.call('/api/auth/login', {
    method: 'POST',
    body: { email: 'a@example.com', password: 'x', isAdmin: true },
  });
  assert.equal(res.status, 400);
});
