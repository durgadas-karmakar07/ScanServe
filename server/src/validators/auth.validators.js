import { z } from 'zod';
import { nameSchema, upiIdSchema } from './common.js';

// bcrypt only uses the first 72 bytes, so longer passwords are rejected instead of silently cut.
const MAX_PASSWORD_BYTES = 72;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const email = z
  .string({ error: 'Enter your email' })
  .trim()
  .toLowerCase()
  .max(254, 'Email is too long')
  .pipe(z.email({ error: 'Enter a valid email address' }));

// A password being set (sign-up, change password, reset by the admin).
export const newPasswordSchema = z
  .string({ error: 'Enter a password' })
  .min(8, 'Use at least 8 characters')
  .refine((value) => new TextEncoder().encode(value).length <= MAX_PASSWORD_BYTES, {
    error: 'Password is too long',
  });

export const registerSchema = z
  .object({
    restaurantName: nameSchema('your café name'),
    slug: z
      .string({ error: 'Enter a link name' })
      .trim()
      .toLowerCase()
      .min(3, 'Use at least 3 characters')
      .max(40, 'Use at most 40 characters')
      .regex(SLUG_PATTERN, 'Use only letters, numbers and single dashes, e.g. royal-cafe'),
    upiId: upiIdSchema,
    ownerName: nameSchema('your name'),
    email,
    password: newPasswordSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email,
    password: z.string({ error: 'Enter your password' }).min(1, 'Enter your password').max(200),
  })
  .strict();

// Settings → Change password. The owner is already logged in, so a wrong current password can
// be named (unlike login, this reveals nothing about other accounts).
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ error: 'Enter your current password' })
      .min(1, 'Enter your current password')
      .max(200),
    newPassword: newPasswordSchema,
  })
  .strict();

// Forgot password, step 1: which account.
export const forgotPasswordSchema = z.object({ email }).strict();

// Forgot password, step 2: the 6-digit code from the email and the new password.
export const resetPasswordSchema = z
  .object({
    email,
    code: z
      .string({ error: 'Enter the 6-digit code' })
      .trim()
      .regex(/^\d{6}$/, 'Enter the 6-digit code from the email'),
    newPassword: newPasswordSchema,
  })
  .strict();
