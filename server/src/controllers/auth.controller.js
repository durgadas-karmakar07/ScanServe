import { Restaurant } from '../models/Restaurant.js';
import { Staff } from '../models/Staff.js';
import { changeOwnerPassword, loginOwner, registerOwner } from '../services/auth.service.js';
import {
  assertEmailEnabled,
  requestPasswordReset,
  resetPassword,
} from '../services/passwordReset.service.js';
import { notifySignup } from '../services/notify.service.js';
import { disconnectKitchen } from '../socket/emit.js';
import { AppError } from '../utils/AppError.js';

export async function register(req, res) {
  const session = await registerOwner(req.valid.body);
  res.status(201).json(session);
  notifySignup(session);
}

export async function login(req, res) {
  const session = await loginOwner(req.valid.body);
  res.json(session);
}

export async function me(req, res) {
  const restaurant = await Restaurant.findById(req.auth.restaurantId);
  if (!restaurant) {
    throw new AppError(401, 'UNAUTHORIZED', 'Your session has ended. Please log in again.');
  }
  res.json({ staff: req.staff.toPublic(), restaurant: restaurant.toPublic() });
}

// POST /api/auth/logout-all — for a lost phone or a login left on someone else's device. Raising
// tokenVersion makes every token issued so far fail on its next request, and the café's kitchen
// screens are disconnected so their live connection has to log in again too.
export async function logoutEverywhere(req, res) {
  await Staff.updateOne({ _id: req.staff._id }, { $inc: { tokenVersion: 1 } });
  disconnectKitchen(req.auth.restaurantId);
  res.status(204).end();
}

// POST /api/auth/change-password — every older login ends (like Log out everywhere); the answer
// carries a new token so this device stays logged in.
export async function changePassword(req, res) {
  const session = await changeOwnerPassword({
    staffId: req.auth.staffId,
    restaurantId: req.auth.restaurantId,
    ...req.valid.body,
  });
  disconnectKitchen(req.auth.restaurantId);
  res.json(session);
}

// POST /api/auth/forgot-password — always the same answer, sent before any lookup, so it never
// shows whether the email has an account. The code is made and emailed after answering.
export async function forgotPassword(req, res) {
  assertEmailEnabled();
  res.status(202).json({ ok: true });
  requestPasswordReset(req.valid.body.email).catch((err) => {
    console.error(`[POST /api/auth/forgot-password] code not sent: ${err.message}`);
  });
}

// POST /api/auth/reset-password — the emailed code and a new password; answers with a session,
// so the owner is logged in straight away.
export async function resetPasswordWithCode(req, res) {
  res.json(await resetPassword(req.valid.body));
}
