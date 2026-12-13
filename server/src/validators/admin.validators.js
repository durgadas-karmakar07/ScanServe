import { z } from 'zod';

// Admin → change a café's plan. addDays extends from the current end date (or from today if it
// already ended or had none); hasNoEndDate removes the end date; isSuspended pauses the café.
export const updateCafePlanSchema = z
  .object({
    addDays: z.number().int().min(1).max(400),
    hasNoEndDate: z.literal(true),
    isSuspended: z.boolean(),
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, { error: 'Nothing to update' })
  .refine((value) => !(value.addDays && value.hasNoEndDate), {
    error: 'Choose either more days or no end date',
  });

// Admin → reset an owner's password. The admin types their own password again, so a stolen
// admin login token alone cannot take over other cafés.
export const resetOwnerPasswordSchema = z
  .object({
    adminPassword: z
      .string({ error: 'Enter your password' })
      .min(1, 'Enter your password')
      .max(200),
  })
  .strict();
