import { Restaurant } from '../models/Restaurant.js';
import {
  checkOnlinePayment,
  connectRazorpay,
  disconnectRazorpay,
  setOnlinePaymentOn,
  startOnlinePayment,
} from '../services/onlinePayment.service.js';
import { AppError } from '../utils/AppError.js';

// The café's details for the order page (same shape as order.controller).
async function cafeForOrder(restaurantId) {
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return null;
  return {
    name: restaurant.name,
    slug: restaurant.slug,
    upiId: restaurant.upiId,
    logoUrl: restaurant.toCustomer().logoUrl,
    canPayOnline: restaurant.canPayOnline(),
    googleReviewUrl: restaurant.googleReviewUrl,
  };
}

// ---- Owner (Settings → Online payments) ----

// PUT /api/restaurant/razorpay — connect (or replace) the café's Razorpay keys.
export async function putRazorpay(req, res) {
  const restaurant = await connectRazorpay(req.auth.restaurantId, req.valid.body);
  if (!restaurant) throw new AppError(404, 'RESTAURANT_NOT_FOUND', 'Café not found.');
  res.json({ restaurant: restaurant.toPublic() });
}

// PATCH /api/restaurant/razorpay — offer "Pay online" to customers, or not.
export async function patchRazorpay(req, res) {
  const restaurant = await setOnlinePaymentOn(req.auth.restaurantId, req.valid.body.isEnabled);
  res.json({ restaurant: restaurant.toPublic() });
}

// DELETE /api/restaurant/razorpay — forget the keys.
export async function deleteRazorpay(req, res) {
  const restaurant = await disconnectRazorpay(req.auth.restaurantId);
  if (!restaurant) throw new AppError(404, 'RESTAURANT_NOT_FOUND', 'Café not found.');
  res.json({ restaurant: restaurant.toPublic() });
}

// POST /api/orders/:id/check-online — the owner asks Razorpay about an order's online payment
// (for a customer who closed the page before coming back).
export async function ownerCheckOnline(req, res) {
  const { order, isPaid } = await checkOnlinePayment({
    orderId: req.valid.params.id,
    scope: { restaurantId: req.auth.restaurantId },
  });
  res.json({ order: order.toKitchen(), isPaid });
}

// ---- Customer ----

// POST /api/public/orders/:id/pay-online — a Razorpay payment page for this phone's ready order:
// { url } to open, or { order, isPaid: true } when it is already paid.
export async function customerPayOnline(req, res) {
  const result = await startOnlinePayment({
    orderId: req.valid.params.id,
    deviceId: req.device.deviceId,
  });
  if (result.url) return res.json({ url: result.url });
  res.json({
    isPaid: true,
    order: result.order.toCustomer(),
    restaurant: await cafeForOrder(result.order.restaurantId),
  });
}

// POST /api/public/orders/:id/check-online — after Razorpay sends the customer back.
export async function customerCheckOnline(req, res) {
  const { order, isPaid } = await checkOnlinePayment({
    orderId: req.valid.params.id,
    scope: { deviceId: req.device.deviceId },
  });
  res.json({
    isPaid,
    order: order.toCustomer(),
    restaurant: await cafeForOrder(order.restaurantId),
  });
}
