import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Restaurant } from '../models/Restaurant.js';
import { Staff } from '../models/Staff.js';
import { disconnectKitchen } from '../socket/emit.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword } from './auth.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CAFES = 500;
// Letters and digits that cannot be mixed up when read out or typed from WhatsApp (no 0/o, 1/l/i).
const PASSWORD_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const TEMPORARY_PASSWORD_LENGTH = 10;

const cafeNotFound = () => new AppError(404, 'CAFE_NOT_FOUND', 'This café was not found.');

function toAdminCafe(cafe, owner, activity) {
  return {
    id: cafe.id,
    name: cafe.name,
    slug: cafe.slug,
    createdAt: cafe.createdAt,
    isAcceptingOrders: cafe.isAcceptingOrders,
    plan: { endsAt: cafe.planEndsAt, isSuspended: cafe.isSuspended, isActive: cafe.isPlanActive() },
    owner: owner
      ? { name: owner.name, email: owner.email, hasTemporaryPassword: owner.hasTemporaryPassword }
      : null,
    ordersLast30Days: activity?.orders ?? 0,
    lastOrderAt: activity?.lastOrderAt ?? null,
  };
}

// Every café, newest first, with its owner and how much it was used in the last 30 days.
export async function listCafes() {
  const cafes = await Restaurant.find().sort({ createdAt: -1 }).limit(MAX_CAFES);
  const ids = cafes.map((cafe) => cafe._id);
  const since = new Date(Date.now() - 30 * DAY_MS);
  const [owners, activity] = await Promise.all([
    Staff.find({ restaurantId: mongoose.trusted({ $in: ids }), role: 'owner' }),
    Order.aggregate([
      { $match: { restaurantId: { $in: ids }, createdAt: { $gte: since } } },
      {
        $group: { _id: '$restaurantId', orders: { $sum: 1 }, lastOrderAt: { $max: '$createdAt' } },
      },
    ]),
  ]);
  const ownerByCafe = new Map(owners.map((owner) => [String(owner.restaurantId), owner]));
  const activityByCafe = new Map(activity.map((row) => [String(row._id), row]));
  return cafes.map((cafe) =>
    toAdminCafe(cafe, ownerByCafe.get(cafe.id), activityByCafe.get(cafe.id)),
  );
}

export async function updateCafePlan(cafeId, { addDays, hasNoEndDate, isSuspended }) {
  const cafe = await Restaurant.findById(cafeId);
  if (!cafe) throw cafeNotFound();

  const now = Date.now();
  if (addDays) {
    const from =
      cafe.planEndsAt && cafe.planEndsAt.getTime() > now ? cafe.planEndsAt.getTime() : now;
    cafe.planEndsAt = new Date(from + addDays * DAY_MS);
  }
  if (hasNoEndDate) cafe.planEndsAt = null;
  if (isSuspended !== undefined) cafe.isSuspended = isSuspended;
  await cafe.save();

  const owner = await Staff.findOne({ restaurantId: cafe._id, role: 'owner' });
  return toAdminCafe(cafe, owner, null);
}

function temporaryPassword() {
  return Array.from(
    { length: TEMPORARY_PASSWORD_LENGTH },
    () => PASSWORD_ALPHABET[crypto.randomInt(PASSWORD_ALPHABET.length)],
  ).join('');
}

// "Forgot password": the owner asks the admin (on WhatsApp), the admin gives them a temporary
// password, and the owner sets their own in Settings. Every old login of that owner ends.
export async function resetOwnerPassword({ adminStaffId, adminPassword, cafeId }) {
  const admin = await Staff.findById(adminStaffId).select('+passwordHash');
  if (!admin || !(await bcrypt.compare(adminPassword, admin.passwordHash))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Please check the highlighted fields.', {
      adminPassword: 'This is not your password',
    });
  }

  const owner = await Staff.findOne({ restaurantId: cafeId, role: 'owner' });
  if (!owner) throw cafeNotFound();

  const password = temporaryPassword();
  await Staff.updateOne(
    { _id: owner._id },
    {
      $set: { passwordHash: await hashPassword(password), hasTemporaryPassword: true },
      $inc: { tokenVersion: 1 },
    },
  );
  disconnectKitchen(cafeId);
  return { email: owner.email, temporaryPassword: password };
}
