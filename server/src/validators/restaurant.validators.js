import { z } from 'zod';
import {
  hasAtLeastOneField,
  nameSchema,
  optionalLineSchema,
  photoInputSchema,
  upiIdSchema,
} from './common.js';

// Google review links come from the Google Business Profile ("Ask for reviews") or Google Maps.
// Only Google addresses are accepted, so the button can never send customers somewhere else.
const GOOGLE_REVIEW_HOSTS = new Set([
  'g.page',
  'goo.gl',
  'maps.app.goo.gl',
  'google.com',
  'www.google.com',
  'maps.google.com',
  'search.google.com',
  'business.google.com',
  'google.co.in',
  'www.google.co.in',
]);

const isGoogleLink = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && GOOGLE_REVIEW_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
};

// An empty string removes the link (no "Rate us on Google" button).
const googleReviewUrlSchema = z
  .string()
  .trim()
  .max(300, 'This link is too long')
  .refine((value) => value === '' || isGoogleLink(value), {
    error: 'Paste the review link from your Google Business Profile (https://g.page/r/…)',
  });

// The slug is not editable: it is printed on the QR poster on the menu board.
export const updateRestaurantSchema = z
  .object({
    name: nameSchema('your café name'),
    tagline: optionalLineSchema(80),
    upiId: upiIdSchema,
    isAcceptingOrders: z.boolean(),
    isDailyReportOn: z.boolean(),
    googleReviewUrl: googleReviewUrlSchema,
    coverPhoto: photoInputSchema,
    logo: photoInputSchema,
  })
  .partial()
  .strict()
  .refine(hasAtLeastOneField, { error: 'Nothing to update' });
