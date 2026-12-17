import { env } from '../config/env.js';
import { findPlan } from '../config/plans.js';
import { asEmail, formatDateTimeText } from '../utils/emailLayout.js';
import { isEmailEnabled, sendEmail } from '../utils/mailer.js';
import { formatRupeesText } from '../utils/money.js';

// Emails that keep the ScanServe operator (ADMIN_EMAILS) up to date as things happen, and the
// owner's receipt after paying for a plan. They are sent after the request has been answered:
// a failed email is logged and never fails the sign-up or the payment itself.

const HOUR_MS = 60 * 60 * 1000;
// A problem with ScanServe's own Razorpay account is emailed at most this often.
const PROBLEM_ALERT_GAP_MS = 6 * HOUR_MS;
let lastProblemAlertAt = 0;

const menuUrl = (slug) => `${env.CLIENT_ORIGIN}/m/${slug}`;

const ADMIN_FOOTER = 'You get this because your email is in ADMIN_EMAILS on the ScanServe server.';

async function emailAdmins(email, what) {
  if (!isEmailEnabled) return;
  for (const to of env.ADMIN_EMAILS) {
    try {
      await sendEmail({ to, ...email });
    } catch (err) {
      console.error(`[notify] ${what} email not sent: ${err.message}`);
    }
  }
}

// Runs an email job after the answer was sent; a failure is logged only.
const later = (job, what) => {
  job().catch((err) => console.error(`[notify] ${what}: ${err.message}`));
};

// A new café signed up (its 30-day free trial started).
export function notifySignup({ restaurant, staff }) {
  later(
    () =>
      emailAdmins(
        {
          subject: `New café on ScanServe: ${restaurant.name}`,
          ...asEmail(
            `New café: ${restaurant.name}`,
            [
              ['Owner', staff.name],
              ['Email', staff.email],
              ['Menu link', menuUrl(restaurant.slug)],
              ['Signed up', formatDateTimeText(new Date())],
              [
                'Free trial ends',
                restaurant.plan.endsAt ? formatDateTimeText(new Date(restaurant.plan.endsAt)) : '-',
              ],
            ],
            ADMIN_FOOTER,
          ),
        },
        'sign-up',
      ),
    'sign-up',
  );
}

// A café paid for a plan (Razorpay confirmed it): you get the details, the owner a receipt.
export function notifyPlanPayment({ payment, restaurant, owner }) {
  const plan = findPlan(payment.planId);
  const planLabel = plan?.label ?? payment.planId;
  const endsText = payment.planEndsAt ? formatDateTimeText(payment.planEndsAt) : 'no end date';
  later(async () => {
    await emailAdmins(
      {
        subject: `Payment received: ${formatRupeesText(payment.amount)} from ${restaurant.name}`,
        ...asEmail(
          `${formatRupeesText(payment.amount)} received`,
          [
            ['Café', restaurant.name],
            ['Owner', owner ? `${owner.name}, ${owner.email}` : '-'],
            ['Plan', planLabel],
            ['Amount', formatRupeesText(payment.amount)],
            ['Razorpay payment ID', payment.paymentId ?? '-'],
            ['Paid', formatDateTimeText(payment.paidAt)],
            ['Plan now ends', endsText],
          ],
          ADMIN_FOOTER,
        ),
      },
      'payment',
    );
    if (!isEmailEnabled || !owner) return;
    await sendEmail({
      to: owner.email,
      subject: `ScanServe receipt: ${planLabel} plan for ${restaurant.name}`,
      ...asEmail(
        'Thank you for your payment',
        [
          ['Café', restaurant.name],
          ['Plan', planLabel],
          ['Amount paid', formatRupeesText(payment.amount)],
          ['Paid on', formatDateTimeText(payment.paidAt)],
          ['Razorpay payment ID', payment.paymentId ?? '-'],
          ['Your plan now ends', endsText],
        ],
        'Keep this email as your receipt. Questions? Reply to this email.',
        { intro: 'Your payment is confirmed and your café is open for orders.' },
      ),
    });
  }, 'payment emails');
}

// Plans that ended last night without a payment (from the nightly job), in one email.
export async function notifyPlansEnded(cafes) {
  if (cafes.length === 0) return;
  await emailAdmins(
    {
      subject: `ScanServe: ${cafes.length === 1 ? `plan ended for ${cafes[0].name}` : `${cafes.length} plans ended`}`,
      ...asEmail(
        cafes.length === 1 ? 'A plan ended without payment' : 'Plans ended without payment',
        cafes.map((cafe) => [
          cafe.name,
          `ended ${formatDateTimeText(cafe.planEndsAt)} · ${cafe.ownerEmail ?? 'no owner'} · ${menuUrl(cafe.slug)}`,
        ]),
        `These cafés are locked until they pay. ${ADMIN_FOOTER}`,
      ),
    },
    'plans ended',
  );
}

// Something is wrong with ScanServe's own Razorpay account (wrong keys, account not active):
// owners cannot pay, so you hear about it, at most once every few hours.
export function alertBillingProblem(reason) {
  const now = Date.now();
  if (now - lastProblemAlertAt < PROBLEM_ALERT_GAP_MS) return;
  lastProblemAlertAt = now;
  later(
    () =>
      emailAdmins(
        {
          subject: 'ScanServe: owners cannot pay for plans right now',
          ...asEmail(
            'Razorpay refused a plan payment page',
            [
              ['When', formatDateTimeText(new Date(now))],
              ['Razorpay said', reason],
            ],
            `Check the BILLING_RAZORPAY_* keys on Render and your Razorpay account. ${ADMIN_FOOTER}`,
          ),
        },
        'billing problem',
      ),
    'billing problem',
  );
}
