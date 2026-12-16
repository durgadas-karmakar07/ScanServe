import { z } from 'zod';

// Razorpay Dashboard → Account & Settings → API Keys: the Key ID and Key Secret (test or live).
export const razorpayKeysSchema = z
  .object({
    keyId: z
      .string({ error: 'Enter your Razorpay Key ID' })
      .trim()
      .regex(/^rzp_(test|live)_[A-Za-z0-9]{8,30}$/, 'Starts with rzp_test_ or rzp_live_'),
    keySecret: z
      .string({ error: 'Enter your Razorpay Key Secret' })
      .trim()
      .regex(/^[A-Za-z0-9]{10,64}$/, 'Paste the Key Secret exactly as Razorpay shows it'),
  })
  .strict();

export const onlinePaymentToggleSchema = z.object({ isEnabled: z.boolean() }).strict();
