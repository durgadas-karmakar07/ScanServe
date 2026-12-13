import { z } from 'zod';

const base64Url = (max) =>
  z
    .string()
    .max(max)
    .regex(/^[A-Za-z0-9_-]+=*$/, 'Invalid key');

// What a browser gives when alerts are turned on (PushSubscription.toJSON(), endpoint and keys).
export const subscriptionSchema = z
  .object({
    endpoint: z.url().max(1000),
    keys: z.object({ p256dh: base64Url(200), auth: base64Url(50) }).strict(),
  })
  .strict();

export const unsubscribeSchema = z.object({ endpoint: z.url().max(1000) }).strict();
