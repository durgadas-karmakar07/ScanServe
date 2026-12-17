import { getBilling, startCheckout } from '../services/billing.service.js';

// GET /api/billing — the Plan page: plans, the café's plan and its last payment. Recent payment
// pages are checked with Razorpay first, so this also confirms a payment after the owner comes
// back from Razorpay (and works the same on a refresh).
export async function getBillingStatus(req, res) {
  res.json(await getBilling(req.auth.restaurantId));
}

// POST /api/billing/checkout — { url } of a Razorpay payment page for the chosen plan.
export async function postCheckout(req, res) {
  res.json(await startCheckout(req.auth.restaurantId, req.valid.body.planId));
}
