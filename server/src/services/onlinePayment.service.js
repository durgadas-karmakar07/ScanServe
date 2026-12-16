import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Order } from '../models/Order.js';
import { Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/AppError.js';
import { checkKeys, createPaymentLink, fetchPaymentLink } from '../utils/razorpay.js';
import { openSecret, sealSecret } from '../utils/secretBox.js';
import { changeOrderStatus } from './order.service.js';

// How long a Razorpay payment page works (Razorpay needs at least 15 minutes).
const LINK_MINUTES = 30;
// A page with less time left than this is not handed out again; a new one is made.
const REUSE_MARGIN_MS = 60_000;

const notWorking = () =>
  new AppError(
    502,
    'ONLINE_PAYMENT_FAILED',
    'Online payment is not working right now. Please pay by UPI or cash.',
  );

// ---- Owner: connect the café's own Razorpay account ----

// Saves the café's Razorpay keys after Razorpay itself accepts them. The secret is sealed and
// is never sent back to any screen.
export async function connectRazorpay(restaurantId, { keyId, keySecret }) {
  try {
    await checkKeys({ keyId, keySecret });
  } catch (err) {
    if (err.status === 401 || err.status === 400) {
      throw new AppError(400, 'RAZORPAY_KEYS_INVALID', 'Please check the highlighted fields.', {
        keySecret: 'Razorpay did not accept this Key ID and Key Secret',
      });
    }
    throw new AppError(502, 'RAZORPAY_UNREACHABLE', 'Could not reach Razorpay. Please try again.');
  }
  return Restaurant.findByIdAndUpdate(
    restaurantId,
    {
      $set: {
        razorpay: {
          keyId,
          keySecretSealed: sealSecret(keySecret),
          isEnabled: true,
          connectedAt: new Date(),
        },
      },
    },
    { returnDocument: 'after' },
  );
}

export async function setOnlinePaymentOn(restaurantId, isEnabled) {
  const restaurant = await Restaurant.findOneAndUpdate(
    { _id: restaurantId, 'razorpay.keyId': mongoose.trusted({ $type: 'string' }) },
    { $set: { 'razorpay.isEnabled': isEnabled } },
    { returnDocument: 'after' },
  );
  if (!restaurant) {
    throw new AppError(409, 'RAZORPAY_NOT_CONNECTED', 'Connect your Razorpay account first.');
  }
  return restaurant;
}

export function disconnectRazorpay(restaurantId) {
  return Restaurant.findByIdAndUpdate(
    restaurantId,
    { $set: { razorpay: null } },
    { returnDocument: 'after' },
  );
}

// The café and its usable keys, or null when Razorpay is not connected or its secret cannot be
// opened (for example after JWT_SECRET changed: the owner connects again).
async function cafeWithKeys(restaurantId) {
  const restaurant = await Restaurant.findById(restaurantId).select('+razorpay.keySecretSealed');
  if (!restaurant?.razorpay?.keyId) return null;
  try {
    const keySecret = openSecret(restaurant.razorpay.keySecretSealed);
    return { restaurant, keys: { keyId: restaurant.razorpay.keyId, keySecret } };
  } catch {
    console.error(`[online payment] stored Razorpay secret unreadable for café ${restaurant.slug}`);
    return null;
  }
}

// ---- Checking a payment with Razorpay (the only proof that counts) ----

// Asks Razorpay about the order's payment page. If Razorpay says it is fully paid for this
// order, the order becomes paid, already checked (no owner check needed).
async function confirmWithRazorpay(order, keys) {
  let link;
  try {
    link = await fetchPaymentLink(keys, order.onlinePayment.linkId);
  } catch (err) {
    console.error(`[online payment] check failed: ${err.message}`);
    throw notWorking();
  }
  const isPaid =
    link.status === 'paid' &&
    Number(link.amount_paid) >= order.total * 100 &&
    String(link.reference_id ?? '').startsWith(`${order.id}-`);
  if (!isPaid) return { isPaid: false, order };

  const paymentId =
    (link.payments ?? []).find((payment) => payment.status === 'captured')?.payment_id ?? null;
  const paid = await changeOrderStatus({
    orderId: order.id,
    status: 'paid',
    scope: { restaurantId: order.restaurantId },
    changes: {
      paymentMethod: 'online',
      paidMarkedBy: 'razorpay',
      paymentCheck: 'received',
      paymentCheckedAt: new Date(),
      'onlinePayment.paymentId': paymentId,
    },
  });
  return { isPaid: true, order: paid };
}

// ---- Customer: pay online ----

// Gives the customer a Razorpay payment page for their ready order (pay after eating), making a
// new one only when the last one has run out of time.
export async function startOnlinePayment({ orderId, deviceId }) {
  const order = await Order.findOne({ _id: orderId, deviceId });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'This order was not found on this phone.');
  if (order.status === 'paid') return { order, isPaid: true };
  if (order.status !== 'ready') {
    throw new AppError(409, 'NOT_READY', 'You can pay once your order is ready.');
  }
  const cafe = await cafeWithKeys(order.restaurantId);
  if (!cafe || !cafe.restaurant.razorpay.isEnabled) {
    throw new AppError(409, 'ONLINE_PAYMENT_OFF', 'This café does not take online payment.');
  }

  const now = Date.now();
  if (order.onlinePayment) {
    if (order.onlinePayment.expiresAt.getTime() - now > REUSE_MARGIN_MS) {
      return { url: order.onlinePayment.url };
    }
    // The last page has ended: first make sure it was not paid at the last moment.
    const checked = await confirmWithRazorpay(order, cafe.keys);
    if (checked.isPaid) return { order: checked.order, isPaid: true };
  }

  const attempt = (order.onlinePayment?.attempt ?? 0) + 1;
  const expiresAt = new Date(now + LINK_MINUTES * 60_000);
  let link;
  try {
    link = await createPaymentLink(cafe.keys, {
      amountPaise: order.total * 100,
      referenceId: `${order.id}-${attempt}`,
      description: `Order #${order.orderNumber} at ${cafe.restaurant.name}`.slice(0, 200),
      callbackUrl: `${env.CLIENT_ORIGIN}/m/${cafe.restaurant.slug}/order/${order.id}`,
      expireBy: Math.floor(expiresAt.getTime() / 1000),
    });
  } catch (err) {
    console.error(`[online payment] page not made: ${err.message}`);
    throw notWorking();
  }
  await Order.updateOne(
    { _id: order._id, status: 'ready' },
    { $set: { onlinePayment: { linkId: link.id, url: link.short_url, attempt, expiresAt } } },
  );
  return { url: link.short_url };
}

// After the Razorpay page sends the customer back (or when the owner asks): is it paid?
// scope: { deviceId } for the customer's phone, { restaurantId } for the owner.
export async function checkOnlinePayment({ orderId, scope }) {
  const order = await Order.findOne({ _id: orderId, ...scope });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  if (order.status === 'paid' || !order.onlinePayment) {
    return { order, isPaid: order.status === 'paid' };
  }
  const cafe = await cafeWithKeys(order.restaurantId);
  if (!cafe) throw notWorking();
  return confirmWithRazorpay(order, cafe.keys);
}
