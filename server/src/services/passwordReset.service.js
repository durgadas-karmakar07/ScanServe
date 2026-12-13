import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { PasswordReset } from '../models/PasswordReset.js';
import { Restaurant } from '../models/Restaurant.js';
import { Staff } from '../models/Staff.js';
import { disconnectKitchen } from '../socket/emit.js';
import { AppError } from '../utils/AppError.js';
import { isEmailEnabled, sendEmail } from '../utils/mailer.js';
import { hashPassword, toSession } from './auth.service.js';

const CODE_LIFETIME_MINUTES = 10;
export const MAX_CODE_ATTEMPTS = 5;

// Keyed with the server secret, so a copy of the database alone is not enough to try all
// one million codes offline.
const hashCode = (code) => crypto.createHmac('sha256', env.JWT_SECRET).update(code).digest('hex');

const sameHash = (a, b) =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// One message for every failure (wrong code, expired, too many tries, unknown email), so the
// answer never shows whether an email has an account.
const invalidCode = () =>
  new AppError(400, 'INVALID_CODE', 'This code is wrong or has expired. Ask for a new code.', {
    code: 'This code is wrong or has expired.',
  });

function resetEmail(code) {
  const text =
    `Your ScanServe password reset code is ${code}.\n\n` +
    `It works for ${CODE_LIFETIME_MINUTES} minutes. If you did not ask for it, ignore this ` +
    'email: your password stays the same.';
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:16px;color:#1c1714">' +
    '<p>Your ScanServe password reset code is:</p>' +
    `<p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>` +
    `<p>It works for ${CODE_LIFETIME_MINUTES} minutes. If you did not ask for it, ignore this ` +
    'email: your password stays the same.</p></div>';
  return { subject: `${code} is your ScanServe reset code`, text, html };
}

export function assertEmailEnabled() {
  if (!isEmailEnabled) {
    throw new AppError(503, 'EMAIL_NOT_CONFIGURED', 'Password reset by email is not set up yet.');
  }
}

// "Forgot password": makes a new 6-digit code for the owner with this email and emails it. The
// controller answers before this runs, the same way whether or not the email has an account, so
// neither the answer nor its timing tells an outsider which emails are registered.
export async function requestPasswordReset(email) {
  const staff = await Staff.findOne({ email });
  if (!staff) return;

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  await PasswordReset.findOneAndUpdate(
    { staffId: staff._id },
    {
      $set: {
        codeHash: hashCode(code),
        attempts: 0,
        expiresAt: new Date(Date.now() + CODE_LIFETIME_MINUTES * 60_000),
      },
    },
    { upsert: true },
  );
  await sendEmail({ to: staff.email, ...resetEmail(code) });
}

// Checks the code and sets the new password. Every older login ends (tokenVersion), and the
// answer logs this device in.
export async function resetPassword({ email, code, newPassword }) {
  const staff = await Staff.findOne({ email });
  if (!staff) throw invalidCode();

  // Counting the try first (atomically) means parallel guesses cannot get more than
  // MAX_CODE_ATTEMPTS chances at one code.
  const reset = await PasswordReset.findOneAndUpdate(
    {
      staffId: staff._id,
      expiresAt: mongoose.trusted({ $gt: new Date() }),
      attempts: mongoose.trusted({ $lt: MAX_CODE_ATTEMPTS }),
    },
    { $inc: { attempts: 1 } },
    { returnDocument: 'after' },
  );
  if (!reset || !sameHash(hashCode(code), reset.codeHash)) throw invalidCode();

  // A code works once: deleting it first means a second request with it fails.
  const { deletedCount } = await PasswordReset.deleteOne({ _id: reset._id });
  if (deletedCount === 0) throw invalidCode();

  const [updated, restaurant] = await Promise.all([
    Staff.findOneAndUpdate(
      { _id: staff._id },
      {
        $set: { passwordHash: await hashPassword(newPassword), hasTemporaryPassword: false },
        $inc: { tokenVersion: 1 },
      },
      { returnDocument: 'after' },
    ),
    Restaurant.findById(staff.restaurantId),
  ]);
  if (!updated || !restaurant) throw invalidCode();
  disconnectKitchen(staff.restaurantId);
  return toSession(updated, restaurant);
}
