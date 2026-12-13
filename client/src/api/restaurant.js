import { request } from './client.js';

export const updateRestaurant = (token, changes) =>
  request('/api/restaurant', { method: 'PATCH', token, body: changes });

// The owner's first-day checklist: { dishCount, hasOrders }.
export const getSetupStatus = (token, options) =>
  request('/api/restaurant/setup', { token, ...options });

// Phones blocked from ordering (from the kitchen's Cancel): { phones: [{ id, name, blockedAt }] }.
export const getBlockedPhones = (token, options) =>
  request('/api/restaurant/blocked-phones', { token, ...options });

export const unblockPhone = (token, entryId) =>
  request(`/api/restaurant/blocked-phones/${encodeURIComponent(entryId)}`, {
    method: 'DELETE',
    token,
  });
