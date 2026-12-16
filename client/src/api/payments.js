import { request } from './client.js';

// Settings → Online payments: the café's own Razorpay account. Each answers { restaurant }.
export const connectRazorpay = (token, keys) =>
  request('/api/restaurant/razorpay', { method: 'PUT', token, body: keys });

export const setOnlinePaymentOn = (token, isEnabled) =>
  request('/api/restaurant/razorpay', { method: 'PATCH', token, body: { isEnabled } });

export const disconnectRazorpay = (token) =>
  request('/api/restaurant/razorpay', { method: 'DELETE', token });
