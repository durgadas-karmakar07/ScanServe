import { env } from '../config/env.js';
import {
  assertPushEnabled,
  removeSubscription,
  saveSubscription,
  sendTestAlert,
} from '../services/push.service.js';

// GET /api/push/public-key — the key a browser needs to turn order alerts on.
export function getPublicKey(req, res) {
  assertPushEnabled();
  res.json({ publicKey: env.VAPID_PUBLIC_KEY });
}

// POST /api/push/subscriptions — this browser gets new-order alerts for the token's café.
export async function postSubscription(req, res) {
  await saveSubscription({
    restaurantId: req.auth.restaurantId,
    staffId: req.auth.staffId,
    ...req.valid.body,
  });
  res.status(204).end();
}

// DELETE /api/push/subscriptions — this browser stops getting alerts.
export async function deleteSubscription(req, res) {
  await removeSubscription({ restaurantId: req.auth.restaurantId, ...req.valid.body });
  res.status(204).end();
}

// POST /api/push/test — a test alert to this browser only.
export async function postTestAlert(req, res) {
  await sendTestAlert({ restaurantId: req.auth.restaurantId, ...req.valid.body });
  res.status(204).end();
}
