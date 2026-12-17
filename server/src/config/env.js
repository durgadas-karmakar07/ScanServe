import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const isValidTimeZone = (timeZone) => {
  try {
    new Intl.DateTimeFormat('en-IN', { timeZone });
    return true;
  } catch {
    return false;
  }
};

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z
    .string({ error: 'is required' })
    .regex(/^mongodb(\+srv)?:\/\//, 'must start with mongodb:// or mongodb+srv://'),
  JWT_SECRET: z.string({ error: 'is required' }).min(32, 'must be at least 32 characters'),
  // CORS compares origins exactly, so "http://localhost:5173/" (trailing slash) would block every request.
  CLIENT_ORIGIN: z
    .url({ error: 'must be a full URL, e.g. http://localhost:5173' })
    .refine((value) => new URL(value).origin === value, {
      error: 'must be an origin with no path or trailing slash, e.g. http://localhost:5173',
    }),
  TZ_BUSINESS: z
    .string()
    .default('Asia/Kolkata')
    .refine(isValidTimeZone, { error: 'must be a valid time zone, e.g. Asia/Kolkata' }),
  // Photo uploads (Cloudinary). Optional: without them the app works and photo upload is off.
  CLOUDINARY_CLOUD_NAME: z
    .string()
    .regex(/^[a-z0-9_-]{1,64}$/i, 'must be the cloud name from the Cloudinary dashboard')
    .optional(),
  CLOUDINARY_API_KEY: z
    .string()
    .regex(/^\d{6,20}$/, 'must be the numeric API key')
    .optional(),
  CLOUDINARY_API_SECRET: z.string().min(10, 'looks too short').optional(),
  // Owner accounts that may open the admin page (all cafés, plans, password resets), as a comma
  // list of their login emails. Empty: nobody is admin.
  ADMIN_EMAILS: z
    .string()
    .transform((value) =>
      value
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.email({ error: 'must be a comma list of emails' })))
    .default([]),
  // Emails (password reset codes) through Brevo's HTTPS API: Render's free plan blocks the SMTP
  // ports, but not HTTPS. Optional, both or none: without them "Forgot password" says it is not
  // set up. MAIL_FROM_EMAIL must be a sender verified in Brevo.
  BREVO_API_KEY: z.string().min(20, 'looks too short').optional(),
  MAIL_FROM_EMAIL: z.email({ error: 'must be an email address' }).optional(),
  MAIL_FROM_NAME: z.string().max(60).default('ScanServe'),
  // The nightly job (GitHub Actions) sends this in X-Job-Secret to start the daily reports.
  // Optional: without it the job route is off. At least 32 random characters.
  JOB_SECRET: z.string().min(32, 'must be at least 32 characters').optional(),
  // New-order alerts on the owner's phone (web push). Optional, both or none: make a pair with
  // npm run push-keys. The private key is a secret; the public one is sent to browsers.
  VAPID_PUBLIC_KEY: z
    .string()
    .regex(/^[A-Za-z0-9_-]{80,100}$/, 'must be the public key from npm run push-keys')
    .optional(),
  VAPID_PRIVATE_KEY: z
    .string()
    .regex(/^[A-Za-z0-9_-]{40,50}$/, 'must be the private key from npm run push-keys')
    .optional(),
  // ScanServe's own Razorpay account: cafés pay for their plan here after the free trial. Live
  // keys only, never test keys. Optional, both or none: without them the Plan page says online
  // payment is not set up yet.
  BILLING_RAZORPAY_KEY_ID: z
    .string()
    .regex(
      /^rzp_live_[A-Za-z0-9]{8,30}$/,
      'must be a live Key ID (starts with rzp_live_); test keys are not accepted',
    )
    .optional(),
  BILLING_RAZORPAY_KEY_SECRET: z
    .string()
    .regex(/^[A-Za-z0-9]{10,64}$/, 'must be the Key Secret exactly as Razorpay shows it')
    .optional(),
  // Only the tests change this (they run a stand-in for Razorpay on this computer).
  RAZORPAY_API_URL: z.url().default('https://api.razorpay.com/v1'),
  // Only the tests change this (they run a stand-in for Brevo on this computer).
  BREVO_API_URL: z.url().default('https://api.brevo.com/v3/smtp/email'),
});

const CLOUDINARY_KEYS = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
const MAIL_KEYS = ['BREVO_API_KEY', 'MAIL_FROM_EMAIL'];
const PUSH_KEYS = ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY'];
const BILLING_KEYS = ['BILLING_RAZORPAY_KEY_ID', 'BILLING_RAZORPAY_KEY_SECRET'];

// Treat blank lines like `PORT=` as "not set" so defaults apply instead of empty strings.
const rawEnv = Object.fromEntries(
  Object.keys(envSchema.shape).map((key) => [key, process.env[key] || undefined]),
);

const result = envSchema
  .refine(
    (values) => {
      const setCount = CLOUDINARY_KEYS.filter((key) => values[key]).length;
      return setCount === 0 || setCount === CLOUDINARY_KEYS.length;
    },
    { error: 'set all three CLOUDINARY_* variables, or none', path: ['CLOUDINARY_*'] },
  )
  .refine(
    (values) => {
      const setCount = MAIL_KEYS.filter((key) => values[key]).length;
      return setCount === 0 || setCount === MAIL_KEYS.length;
    },
    { error: 'set both BREVO_API_KEY and MAIL_FROM_EMAIL, or neither', path: ['BREVO_API_KEY'] },
  )
  .refine(
    (values) => {
      const setCount = PUSH_KEYS.filter((key) => values[key]).length;
      return setCount === 0 || setCount === PUSH_KEYS.length;
    },
    { error: 'set both VAPID_* keys, or neither', path: ['VAPID_*'] },
  )
  .refine(
    (values) => {
      const setCount = BILLING_KEYS.filter((key) => values[key]).length;
      return setCount === 0 || setCount === BILLING_KEYS.length;
    },
    { error: 'set both BILLING_RAZORPAY_* keys, or neither', path: ['BILLING_RAZORPAY_*'] },
  )
  .safeParse(rawEnv);

if (!result.success) {
  // Print only variable names and problems, never the values (they may be secrets).
  console.error('Invalid environment variables (server/.env locally, or the host settings):');
  for (const issue of result.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = Object.freeze(result.data);
export const isProduction = env.NODE_ENV === 'production';
