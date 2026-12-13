import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { Restaurant } from '../models/Restaurant.js';
import { Staff } from '../models/Staff.js';
import { AppError } from '../utils/AppError.js';
import { signToken } from '../utils/token.js';

const BCRYPT_COST = 12;
// Every new café starts with a free trial; the admin adds paid time from the admin page.
export const TRIAL_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

// Checked when the email has no account, so a wrong email takes as long as a wrong password and
// response times do not reveal which emails are registered.
const DUMMY_HASH = await bcrypt.hash('scanserve-timing-guard', BCRYPT_COST);

// Same message for every credential problem (Rules.md section 5).
const invalidCredentials = (statusCode) =>
  new AppError(statusCode, 'INVALID_CREDENTIALS', 'Invalid email or password');

const sessionEnded = () =>
  new AppError(401, 'UNAUTHORIZED', 'Your session has ended. Please log in again.');

export const toSession = (staff, restaurant) => ({
  token: signToken(staff),
  staff: staff.toPublic(),
  restaurant: restaurant.toPublic(),
});

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_COST);

export async function registerOwner({ restaurantName, slug, upiId, ownerName, email, password }) {
  const passwordHash = await hashPassword(password);
  let restaurant;
  let staff;

  try {
    // The café and its owner are saved together or not at all, so a failed sign-up leaves no
    // café without an owner.
    await mongoose.connection.transaction(async (session) => {
      const planEndsAt = new Date(Date.now() + TRIAL_DAYS * DAY_MS);
      [restaurant] = await Restaurant.create([{ name: restaurantName, slug, upiId, planEndsAt }], {
        session,
      });
      [staff] = await Staff.create(
        [{ restaurantId: restaurant._id, name: ownerName, email, passwordHash }],
        { session },
      );
    });
  } catch (err) {
    if (err.code === 11000 && err.keyPattern?.slug) {
      throw new AppError(409, 'SLUG_TAKEN', 'This café link is already taken.', {
        slug: 'This link is already taken. Please choose another.',
      });
    }
    // Answer like a wrong password so sign-up cannot be used to test which emails have accounts.
    if (err.code === 11000 && err.keyPattern?.email) throw invalidCredentials(400);
    throw err;
  }

  return toSession(staff, restaurant);
}

export async function loginOwner({ email, password }) {
  const staff = await Staff.findOne({ email }).select('+passwordHash');
  const isMatch = await bcrypt.compare(password, staff?.passwordHash ?? DUMMY_HASH);
  if (!staff || !isMatch) throw invalidCredentials(401);

  const restaurant = await Restaurant.findById(staff.restaurantId);
  if (!restaurant) throw invalidCredentials(401);

  return toSession(staff, restaurant);
}

// Settings → Change password. The new password also raises tokenVersion (Rules.md section 5), so
// every other login ends; the device that changed it gets a fresh token and stays logged in.
export async function changeOwnerPassword({ staffId, restaurantId, currentPassword, newPassword }) {
  const staff = await Staff.findOne({ _id: staffId, restaurantId }).select('+passwordHash');
  if (!staff) throw sessionEnded();
  if (!(await bcrypt.compare(currentPassword, staff.passwordHash))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Please check the highlighted fields.', {
      currentPassword: 'This is not your current password',
    });
  }
  if (newPassword === currentPassword) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', {
      newPassword: 'Choose a password that is different from the current one',
    });
  }

  const [updated, restaurant] = await Promise.all([
    Staff.findOneAndUpdate(
      { _id: staff._id },
      {
        $set: { passwordHash: await hashPassword(newPassword), hasTemporaryPassword: false },
        $inc: { tokenVersion: 1 },
      },
      { returnDocument: 'after' },
    ),
    Restaurant.findById(restaurantId),
  ]);
  if (!updated || !restaurant) throw sessionEnded();
  return toSession(updated, restaurant);
}
