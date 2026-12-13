import assert from 'node:assert/strict';
import { test } from 'node:test';
import { useApi } from './helpers.js';

const api = useApi();

test("a café's own screens count per café, not against its customers' network limit", async () => {
  const cafe = await api.makeCafe('lim');
  let anonymous;
  for (let i = 0; i < 310; i += 1) anonymous = await api.call(`/api/public/${cafe.slug}/menu`);
  assert.equal(anonymous.status, 429, 'customers on one network: 300 per 15 minutes');

  const owner = await api.call('/api/orders/summary', { token: cafe.token });
  assert.equal(owner.status, 200, 'the owner is not blocked by the busy network');
  const forged = await api.call('/api/orders/summary', { token: `${cafe.token}x` });
  assert.equal(forged.status, 429, 'a forged login still counts by network');
});
