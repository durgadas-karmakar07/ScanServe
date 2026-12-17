import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { findPlan, MONTHLY_PRICE, savingPercent } from '../config/plans.js';
import { PlanPayment } from '../models/PlanPayment.js';
import { Restaurant } from '../models/Restaurant.js';
import { Staff } from '../models/Staff.js';
import { asEmail, formatDateTimeText } from '../utils/emailLayout.js';
import { sendEmail } from '../utils/mailer.js';
import { formatRupeesText } from '../utils/money.js';
import { notifyPlansEnded } from './notify.service.js';

// Reminders to café owners before their trial or paid plan ends, and on the day it ends, sent by
// the nightly job. Each stage goes once per end date (Restaurant.planReminder), however often the
// job runs; a payment moves the end date, so the reminders start again for the new one.

const DAY_MS = 24 * 60 * 60 * 1000;
const STAGE = { WEEK: 1, DAY: 2, ENDED: 3 };
// Plans that ended longer ago than this get no "ended" email (for example cafés that stopped
// before reminders existed).
const ENDED_WINDOW_MS = 7 * DAY_MS;

const planUrl = `${env.CLIENT_ORIGIN}/owner/plan`;

function dueStage(endsAt, now) {
  const left = endsAt.getTime() - now;
  if (left <= 0) return STAGE.ENDED;
  if (left <= DAY_MS) return STAGE.DAY;
  if (left <= 7 * DAY_MS) return STAGE.WEEK;
  return 0;
}

function reminderEmail(stage, cafe, hasPaid, now) {
  const what = hasPaid ? 'ScanServe plan' : 'free month of ScanServe';
  const endsText = formatDateTimeText(cafe.planEndsAt);
  const footer = 'Questions? Reply to this email.';
  const lines = [
    ['Café', cafe.name],
    [stage === STAGE.ENDED ? 'Ended' : 'Ends', endsText],
    [
      'Plans from',
      `${formatRupeesText(MONTHLY_PRICE)} a month (save ${savingPercent(findPlan('1-year'))}% with 1 year)`,
    ],
  ];
  const link = { href: planUrl, label: 'Choose a plan' };

  if (stage === STAGE.ENDED) {
    return {
      subject: `${cafe.name}: your ${what} has ended`,
      ...asEmail(`Your ${what} has ended`, lines, footer, {
        intro:
          'Customers can still see your menu but cannot order, and your owner area is closed. Your menu and orders are safe: pay for a plan and everything opens again at once.',
        link,
      }),
    };
  }
  const daysLeft = Math.max(1, Math.ceil((cafe.planEndsAt.getTime() - now) / DAY_MS));
  const when = stage === STAGE.DAY ? 'within a day' : `in ${daysLeft} days`;
  return {
    subject: `${cafe.name}: your ${what} ends ${when}`,
    ...asEmail(`Your ${what} ends ${when}`, lines, footer, {
      intro:
        'Pay for a plan before then to keep taking orders without a break. The time you pay for is added after your current end date, so paying early loses nothing.',
      link,
    }),
  };
}

// Returns { sent, failed }. The operator gets one email listing the plans that ended.
export async function sendPlanReminders(now = Date.now()) {
  const cafes = await Restaurant.find({
    isSuspended: mongoose.trusted({ $ne: true }),
    planEndsAt: mongoose.trusted({
      $gte: new Date(now - ENDED_WINDOW_MS),
      $lte: new Date(now + 7 * DAY_MS),
    }),
  }).select('name slug planEndsAt planReminder isSuspended');

  const ids = cafes.map((cafe) => cafe._id);
  const [owners, paidIds] = await Promise.all([
    Staff.find({ restaurantId: mongoose.trusted({ $in: ids }), role: 'owner' }).select(
      'restaurantId email',
    ),
    PlanPayment.distinct('restaurantId', {
      restaurantId: mongoose.trusted({ $in: ids }),
      status: 'paid',
    }),
  ]);
  const ownerByCafe = new Map(owners.map((owner) => [String(owner.restaurantId), owner]));
  const paidSet = new Set(paidIds.map(String));

  let sent = 0;
  let failed = 0;
  const ended = [];
  for (const cafe of cafes) {
    const stage = dueStage(cafe.planEndsAt, now);
    const reminder = cafe.planReminder;
    const sentStage =
      reminder && reminder.endsAt.getTime() === cafe.planEndsAt.getTime() ? reminder.stage : 0;
    if (stage === 0 || stage <= sentStage) continue;

    const owner = ownerByCafe.get(cafe.id);
    if (owner) {
      try {
        await sendEmail({
          to: owner.email,
          ...reminderEmail(stage, cafe, paidSet.has(cafe.id), now),
        });
        sent += 1;
      } catch (err) {
        failed += 1;
        console.error(`[plan reminders] email not sent: ${err.message}`);
        // Not marked as sent, so the next run tries again.
        continue;
      }
    }
    if (stage === STAGE.ENDED) {
      ended.push({
        name: cafe.name,
        slug: cafe.slug,
        planEndsAt: cafe.planEndsAt,
        ownerEmail: owner?.email,
      });
    }
    // Only if the end date did not change meanwhile (a payment).
    await Restaurant.updateOne(
      { _id: cafe._id, planEndsAt: cafe.planEndsAt },
      { $set: { planReminder: { endsAt: cafe.planEndsAt, stage } } },
    );
  }
  await notifyPlansEnded(ended);
  return { sent, failed };
}
