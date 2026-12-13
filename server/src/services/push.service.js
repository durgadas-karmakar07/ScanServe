import mongoose from 'mongoose';
import { PushSubscription } from '../models/PushSubscription.js';
import { AppError } from '../utils/AppError.js';
import { formatRupeesText } from '../utils/money.js';
import { isPushEnabled, isPushServiceUrl, sendPush } from '../utils/push.js';

// Enough for every phone and tablet in a café; the oldest is forgotten after that.
const MAX_SUBSCRIPTIONS_PER_CAFE = 20;

export function assertPushEnabled() {
  if (!isPushEnabled) {
    throw new AppError(503, 'PUSH_NOT_CONFIGURED', 'Order alerts are not set up yet.');
  }
}

export async function saveSubscription({ restaurantId, staffId, endpoint, keys }) {
  assertPushEnabled();
  if (!isPushServiceUrl(endpoint)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'This browser cannot get order alerts.');
  }
  // The same browser may have been used for another café before: it now belongs to this one.
  await PushSubscription.findOneAndUpdate(
    { endpoint },
    { $set: { restaurantId, staffId, keys } },
    { upsert: true },
  );
  const extra = await PushSubscription.find({ restaurantId })
    .sort({ createdAt: -1 })
    .skip(MAX_SUBSCRIPTIONS_PER_CAFE)
    .select('_id');
  if (extra.length) {
    await PushSubscription.deleteMany({
      _id: mongoose.trusted({ $in: extra.map((item) => item._id) }),
    });
  }
}

export async function removeSubscription({ restaurantId, endpoint }) {
  await PushSubscription.deleteOne({ restaurantId, endpoint });
}

// Settings → Send a test alert: only to the browser that asked, so it can check alerts work.
export async function sendTestAlert({ restaurantId, endpoint }) {
  assertPushEnabled();
  const subscription = await PushSubscription.findOne({ restaurantId, endpoint });
  if (!subscription) {
    throw new AppError(404, 'NOT_SUBSCRIBED', 'Order alerts are not on for this browser.');
  }
  await sendPush(subscription, {
    title: 'Order alerts are on',
    body: 'New orders will show up like this, even when ScanServe is closed.',
    tag: 'test-alert',
    url: '/owner/overview',
  });
}

const itemsText = (items) => items.map((item) => `${item.qty} × ${item.name}`).join(', ');

// "New order #12 · Rahul: 2 × Chowmein, 1 × Tea · ₹130" on every device of the café that turned
// alerts on. Never awaited by the order itself: an alert must not slow down or fail an order.
export async function notifyNewOrder(restaurantId, order) {
  if (!isPushEnabled) return;
  const subscriptions = await PushSubscription.find({ restaurantId });
  const payload = {
    title: `New order #${order.orderNumber}`,
    body: `${order.customerName}: ${itemsText(order.items)} · ${formatRupeesText(order.total)}`,
    tag: `order-${order.id}`,
    url: '/kitchen',
  };
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await sendPush(subscription, payload);
      } catch (err) {
        // 404 / 410: the browser turned alerts off or was reset; forget it.
        if (err.statusCode === 404 || err.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: subscription._id });
        } else {
          console.error(`[order alert] not sent: ${err.statusCode ?? ''} ${err.message}`);
        }
      }
    }),
  );
}
