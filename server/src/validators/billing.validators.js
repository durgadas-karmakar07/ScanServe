import { z } from 'zod';
import { PLAN_IDS } from '../config/plans.js';

export const checkoutSchema = z
  .object({ planId: z.enum(PLAN_IDS, { error: 'Choose a plan' }) })
  .strict();
