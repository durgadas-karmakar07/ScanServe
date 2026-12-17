import { request } from './client.js';

// The Plan page: { plans, isPaymentOn, payBlock, lastPayment, restaurant }. The server checks
// recent payments with Razorpay first, so this also confirms a payment after coming back.
export const getBilling = (token, options) => request('/api/billing', { token, ...options });

// A Razorpay payment page for the chosen plan: { url }.
export const startCheckout = (token, planId) =>
  request('/api/billing/checkout', { method: 'POST', token, body: { planId } });
