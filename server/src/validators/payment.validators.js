import { z } from 'zod';

// Razorpay Dashboard → Account & Settings → API Keys: the live Key ID and Key Secret. Test keys
// (no real money) are refused: ScanServe only takes real payments.
export const razorpayKeysSchema = z
  .object({
    keyId: z
      .string({ error: 'Enter your Razorpay Key ID' })
      .trim()
      .regex(
        /^rzp_live_[A-Za-z0-9]{8,30}$/,
        'Use your live Key ID (starts with rzp_live_). Test keys are not accepted',
      ),
    keySecret: z
      .string({ error: 'Enter your Razorpay Key Secret' })
      .trim()
      .regex(/^[A-Za-z0-9]{10,64}$/, 'Paste the Key Secret exactly as Razorpay shows it'),
  })
  .strict();

export const onlinePaymentToggleSchema = z.object({ isEnabled: z.boolean() }).strict();
