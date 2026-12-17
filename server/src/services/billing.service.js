import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { findPlan, PLANS } from '../config/plans.js';
import { PlanPayment } from '../models/PlanPayment.js';
import { Restaurant } from '../models/Restaurant.js';
import { Staff } from '../models/Staff.js';
import { AppError } from '../utils/AppError.js';
import { createPaymentLink, fetchPaymentLink } from '../utils/razorpay.js';
import { alertBillingProblem, notifyPlanPayment } from './notify.service.js';

// Cafés pay for ScanServe after the free trial, into ScanServe's own Razorpay account (live keys
// only). The money is real; the only proof of a payment is Razorpay's own answer, fetched by
// this server, never anything the browser sends.

const DAY_MS = 24 * 60 * 60 * 1000;
// How long a payment page works (Razorpay needs at least 15 minutes).
const LINK_MINUTES = 30;
// A page with less time left than this is not handed out again; a new one is made.
const REUSE_MARGIN_MS = 60_000;
// Unpaid pages this recent are asked about again, for an owner who paid and closed the page
// before coming back.
const CHECK_WINDOW_MS = 2 * DAY_MS;
const MAX_CHECKS_PER_CAFE = 3;
const MAX_CHECKS_PER_RUN = 200;

export const isBillingEnabled = Boolean(
  env.BILLING_RAZORPAY_KEY_ID && env.BILLING_RAZORPAY_KEY_SECRET,
);

const billingKeys = () => ({
  keyId: env.BILLING_RAZORPAY_KEY_ID,
  keySecret: env.BILLING_RAZORPAY_KEY_SECRET,
});

// Razorpay's reference for a payment page: unique per page, and ties Razorpay's answer to it.
const referenceFor = (paymentId) => `plan-${paymentId}`;

const cafeNotFound = () => new AppError(404, 'RESTAURANT_NOT_FOUND', 'Café not found.');

// Paid in full, in rupees, for this very page.
const isPaidInFull = (link, payment) =>
  link.status === 'paid' &&
  link.currency === 'INR' &&
  Number(link.amount_paid) >= payment.amount * 100 &&
  link.reference_id === referenceFor(payment.id);

// Marks the payment paid and adds its days to the café's plan in one transaction, so the time is
// added exactly once even if two checks run at the same moment. Time is added from now, or from
// the current end date while the plan still runs, so paying early loses nothing.
async function applyPayment(payment, link) {
  const paymentId =
    (link.payments ?? []).find((item) => item.status === 'captured')?.payment_id ?? null;
  let applied = null;
  let restaurant = null;
  await mongoose.connection.transaction(async (session) => {
    applied = null;
    const claimed = await PlanPayment.findOneAndUpdate(
      { _id: payment._id, status: mongoose.trusted({ $in: ['pending', 'expired'] }) },
      { $set: { status: 'paid', paidAt: new Date(), paymentId } },
      { returnDocument: 'after', session },
    );
    if (!claimed) return;
    restaurant = await Restaurant.findById(payment.restaurantId).session(session);
    if (!restaurant) return;
    // null means "no end date" (set by the admin): nothing to add.
    if (restaurant.planEndsAt) {
      const from = Math.max(Date.now(), restaurant.planEndsAt.getTime());
      restaurant.planEndsAt = new Date(from + claimed.days * DAY_MS);
      await restaurant.save({ session });
    }
    claimed.planEndsAt = restaurant.planEndsAt;
    await claimed.save({ session });
    applied = claimed;
  });
  if (!applied) return null;

  const owner = await Staff.findOne({ restaurantId: restaurant._id, role: 'owner' }).select(
    'name email',
  );
  notifyPlanPayment({ payment: applied, restaurant, owner });
  return applied;
}

// Asks Razorpay about recent unpaid pages (of one café, or of all cafés for the nightly job) and
// adds the time for every one that is now paid. Returns the payments that were added.
export async function syncPendingPayments({ restaurantId } = {}) {
  if (!isBillingEnabled) return [];
  const pending = await PlanPayment.find({
    ...(restaurantId ? { restaurantId } : {}),
    status: 'pending',
    createdAt: mongoose.trusted({ $gte: new Date(Date.now() - CHECK_WINDOW_MS) }),
  })
    .sort({ createdAt: -1 })
    .limit(restaurantId ? MAX_CHECKS_PER_CAFE : MAX_CHECKS_PER_RUN);

  const applied = [];
  for (const payment of pending) {
    let link;
    try {
      link = await fetchPaymentLink(billingKeys(), payment.linkId);
    } catch (err) {
      console.error(`[billing] check failed: ${err.message}`);
      continue;
    }
    if (isPaidInFull(link, payment)) {
      const done = await applyPayment(payment, link);
      if (done) applied.push(done);
    } else if (link.status === 'expired' || link.status === 'cancelled') {
      await PlanPayment.updateOne(
        { _id: payment._id, status: 'pending' },
        { $set: { status: 'expired' } },
      );
    }
  }
  return applied;
}

// Paying is possible for a café with an end date that is not paused by ScanServe.
const payBlock = (restaurant) => {
  if (restaurant.isSuspended) return 'paused';
  if (!restaurant.planEndsAt) return 'no-end-date';
  return null;
};

// The Plan page: the plans, the café's plan, and its last payment. Recent unpaid pages are
// checked with Razorpay first, so coming back from Razorpay opens the café at once.
export async function getBilling(restaurantId) {
  await syncPendingPayments({ restaurantId });
  const [restaurant, lastPayment] = await Promise.all([
    Restaurant.findById(restaurantId),
    PlanPayment.findOne({ restaurantId, status: 'paid' }).sort({ paidAt: -1 }),
  ]);
  if (!restaurant) throw cafeNotFound();
  return {
    plans: PLANS,
    isPaymentOn: isBillingEnabled,
    payBlock: payBlock(restaurant),
    lastPayment: lastPayment ? lastPayment.toOwner() : null,
    restaurant: restaurant.toPublic(),
  };
}

// A Razorpay payment page for the chosen plan. The amount always comes from the server's own
// price list. An open page for the same plan is handed out again instead of making a new one.
export async function startCheckout(restaurantId, planId) {
  if (!isBillingEnabled) {
    throw new AppError(
      503,
      'BILLING_OFF',
      'Online payment for plans is not set up yet. Please email us to renew.',
    );
  }
  const plan = findPlan(planId);
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) throw cafeNotFound();
  const block = payBlock(restaurant);
  if (block === 'paused') {
    throw new AppError(409, 'CAFE_PAUSED', 'Your café is paused by ScanServe. Please email us.');
  }
  if (block === 'no-end-date') {
    throw new AppError(
      409,
      'NO_END_DATE',
      'Your café has no end date, so there is nothing to pay.',
    );
  }

  const now = Date.now();
  const open = await PlanPayment.findOne({
    restaurantId,
    planId,
    status: 'pending',
    expiresAt: mongoose.trusted({ $gt: new Date(now + REUSE_MARGIN_MS) }),
  }).sort({ createdAt: -1 });
  if (open) return { url: open.url };

  const owner = await Staff.findOne({ restaurantId, role: 'owner' }).select('name email');
  const _id = new mongoose.Types.ObjectId();
  const expiresAt = new Date(now + LINK_MINUTES * 60_000);
  let link;
  try {
    link = await createPaymentLink(billingKeys(), {
      amountPaise: plan.price * 100,
      referenceId: referenceFor(_id),
      description: `ScanServe ${plan.label} plan for ${restaurant.name}`.slice(0, 200),
      callbackUrl: `${env.CLIENT_ORIGIN}/owner/plan`,
      expireBy: Math.floor(expiresAt.getTime() / 1000),
      customer: owner ? { name: owner.name, email: owner.email } : undefined,
    });
  } catch (err) {
    console.error(`[billing] payment page not made: ${err.message}`);
    alertBillingProblem(err.message);
    throw new AppError(
      502,
      'BILLING_FAILED',
      'Could not open the payment page. Please try again in a few minutes.',
    );
  }
  await PlanPayment.create({
    _id,
    restaurantId,
    planId,
    amount: plan.price,
    days: plan.days,
    linkId: link.id,
    url: link.short_url,
    expiresAt,
  });
  return { url: link.short_url };
}
