import { request } from './client.js';

// New-order alerts on the owner's devices (web push).
export const getPushPublicKey = (token, options) =>
  request('/api/push/public-key', { token, ...options });

export const savePushSubscription = (token, subscription) =>
  request('/api/push/subscriptions', { method: 'POST', token, body: subscription });

export const deletePushSubscription = (token, endpoint) =>
  request('/api/push/subscriptions', { method: 'DELETE', token, body: { endpoint } });

export const sendTestAlert = (token, endpoint) =>
  request('/api/push/test', { method: 'POST', token, body: { endpoint } });
