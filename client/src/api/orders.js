import { request } from './client.js';

// order: { customerName, checkoutId, items: [{ menuItemId, qty }] }. Prices are worked out by
// the server; the same checkoutId again returns the order already saved.
export const placeOrder = (slug, deviceId, order) =>
  request(`/api/public/${encodeURIComponent(slug)}/orders`, {
    method: 'POST',
    deviceId,
    body: order,
  });

// Only the phone that placed the order can read it.
export const getMyOrder = (orderId, deviceId, options) =>
  request(`/api/public/orders/${encodeURIComponent(orderId)}`, { deviceId, ...options });

// ---- Kitchen (owner login) ----

// New orders, oldest first.
export const getKitchenOrders = (token, options) =>
  request('/api/orders?status=new', { token, ...options });

export const markOrderReady = (token, orderId) =>
  request(`/api/orders/${encodeURIComponent(orderId)}/ready`, { method: 'PATCH', token });

// blockPhone: also stop the phone that placed it from ordering here again (fake orders).
export const cancelOrder = (token, orderId, { blockPhone = false } = {}) =>
  request(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'PATCH',
    token,
    body: blockPhone ? { blockPhone } : undefined,
  });

// ---- Paying (step 1.7) ----

// The customer says they paid: method 'upi' or 'cash'. Only after the order is ready.
export const markMyOrderPaid = (orderId, deviceId, method) =>
  request(`/api/public/orders/${encodeURIComponent(orderId)}/paid`, {
    method: 'POST',
    deviceId,
    body: { method },
  });

// Owner: ready orders that are not paid yet, newest first.
export const getUnpaidOrders = (token, options) =>
  request('/api/orders?status=ready&order=newest', { token, ...options });

export const markOrderPaid = (token, orderId, method) =>
  request(`/api/orders/${encodeURIComponent(orderId)}/mark-paid`, {
    method: 'PATCH',
    token,
    body: { method },
  });

// This phone's open orders (waiting or ready, not paid) at a café, newest first.
export const getMyOpenOrders = (slug, deviceId, options) =>
  request(`/api/public/${encodeURIComponent(slug)}/orders/mine`, { deviceId, ...options });

// Owner dashboard numbers: today's orders and money collected, and what is still open.
export const getOrderSummary = (token, options) =>
  request('/api/orders/summary', { token, ...options });

// Owner: payments customers marked on their phone that are not checked yet ('pending') or were
// not received ('missing'), newest first.
export const getPaymentChecks = (token, options) =>
  request('/api/orders?status=paid&check=pending,missing&order=newest', { token, ...options });

// result: 'received' or 'missing' (Not received).
export const checkPayment = (token, orderId, result) =>
  request(`/api/orders/${encodeURIComponent(orderId)}/payment-check`, {
    method: 'PATCH',
    token,
    body: { result },
  });

// Owner dashboard queue: orders waiting in the kitchen and ready but unpaid, oldest first.
export const getOrderQueue = (token, options) =>
  request('/api/orders?status=new,ready', { token, ...options });

// ---- Online payment through the café's Razorpay ----

// { url } of the Razorpay payment page, or { isPaid: true, order, restaurant }.
export const payOnline = (orderId, deviceId) =>
  request(`/api/public/orders/${encodeURIComponent(orderId)}/pay-online`, {
    method: 'POST',
    deviceId,
  });

// After coming back from Razorpay: { isPaid, order, restaurant }.
export const checkOnlinePayment = (orderId, deviceId) =>
  request(`/api/public/orders/${encodeURIComponent(orderId)}/check-online`, {
    method: 'POST',
    deviceId,
  });

// Owner: ask Razorpay about an order whose customer left before coming back: { isPaid, order }.
export const checkOnlinePaymentAsOwner = (token, orderId) =>
  request(`/api/orders/${encodeURIComponent(orderId)}/check-online`, { method: 'POST', token });
