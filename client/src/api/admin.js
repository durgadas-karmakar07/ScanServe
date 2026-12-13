import { request } from './client.js';

// The ScanServe operator's admin page. The server answers 404 to anyone who is not an admin.

export const getCafes = (token, options) => request('/api/admin/cafes', { token, ...options });

// change: { addDays } | { hasNoEndDate: true } | { isSuspended }
export const updateCafePlan = (token, cafeId, change) =>
  request(`/api/admin/cafes/${encodeURIComponent(cafeId)}`, {
    method: 'PATCH',
    token,
    body: change,
  });

// Answers { email, temporaryPassword } once.
export const resetOwnerPassword = (token, cafeId, adminPassword) =>
  request(`/api/admin/cafes/${encodeURIComponent(cafeId)}/reset-password`, {
    method: 'POST',
    token,
    body: { adminPassword },
  });
