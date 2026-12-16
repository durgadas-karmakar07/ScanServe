import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { JobRun } from '../models/JobRun.js';
import { Order } from '../models/Order.js';
import { Restaurant } from '../models/Restaurant.js';
import { Staff } from '../models/Staff.js';
import { isEmailEnabled, sendEmail } from '../utils/mailer.js';
import { formatRupeesText } from '../utils/money.js';
import { businessDate } from './counter.service.js';
import { buildSummary } from './summary.service.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const money = formatRupeesText;
const ordersText = (count) => `${count} ${count === 1 ? 'order' : 'orders'}`;

// Café and dish names are typed by owners, so they are escaped before going into email HTML.
const escapeHtml = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  );

// Lines of "label: value" as plain text and as a simple HTML table.
function asEmail(title, lines, footer) {
  const text = [title, '', ...lines.map(([label, value]) => `${label}: ${value}`), '', footer]
    .filter((line) => line !== undefined)
    .join('\n');
  const rows = lines
    .map(
      ([label, value]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#6b5f57">${escapeHtml(label)}</td>` +
        `<td style="padding:6px 0;font-weight:bold">${escapeHtml(value)}</td></tr>`,
    )
    .join('');
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:16px;color:#1c1714">' +
    `<p style="font-size:20px;font-weight:bold">${escapeHtml(title)}</p>` +
    `<table style="border-collapse:collapse">${rows}</table>` +
    `<p style="color:#6b5f57;font-size:14px">${escapeHtml(footer)}</p></div>`;
  return { text, html };
}

// The three dishes ordered most today (cancelled orders left out).
async function topDishes(restaurantId, day) {
  return Order.aggregate([
    {
      $match: {
        restaurantId: new mongoose.Types.ObjectId(String(restaurantId)),
        businessDate: day,
        status: { $ne: 'cancelled' },
      },
    },
    { $unwind: '$items' },
    { $group: { _id: '$items.name', qty: { $sum: '$items.qty' } } },
    { $sort: { qty: -1, _id: 1 } },
    { $limit: 3 },
  ]);
}

function ownerReport(cafe, summary, dishes) {
  const { today, open } = summary;
  const lines = [
    ['Orders', String(today.orders)],
    ['Money collected', money(today.paidAmount)],
    ['Cash / UPI', `${money(today.cashAmount)} / ${money(today.upiAmount)}`],
    ...(today.onlineAmount ? [['Online (Razorpay)', money(today.onlineAmount)]] : []),
    ['Still unpaid', `${money(open.unpaidAmount)} (${ordersText(open.readyCount)})`],
  ];
  if (open.toCheckCount) {
    lines.push(['Payments to check', `${open.toCheckCount} (${money(open.toCheckAmount)})`]);
  }
  if (open.missingCount) lines.push(['Money not received', money(open.missingAmount)]);
  if (today.cancelled) lines.push(['Cancelled', String(today.cancelled)]);
  if (dishes.length) {
    lines.push(['Top dishes', dishes.map((dish) => `${dish._id} × ${dish.qty}`).join(', ')]);
  }
  return {
    subject: `${cafe.name}: ${ordersText(today.orders)}, ${money(today.paidAmount)} today`,
    ...asEmail(
      `${cafe.name} · today on ScanServe`,
      lines,
      'You get this email every night. Turn it off in ScanServe → Settings.',
    ),
  };
}

// Every café whose owner wants the report and that had something today: the day's numbers by
// email. A café with no orders, no money and nothing unpaid gets no email (saves the free quota).
async function sendOwnerReports(day) {
  const cafes = await Restaurant.find({ isDailyReportOn: mongoose.trusted({ $ne: false }) }).select(
    'name planEndsAt isSuspended',
  );
  let sent = 0;
  let failed = 0;
  for (const cafe of cafes) {
    if (!cafe.isPlanActive()) continue;
    const summary = await buildSummary(cafe._id);
    const { today, open } = summary;
    if (!today.orders && !today.paidAmount && !open.unpaidAmount && !open.toCheckCount) continue;
    const owner = await Staff.findOne({ restaurantId: cafe._id, role: 'owner' }).select('email');
    if (!owner) continue;
    try {
      await sendEmail({
        to: owner.email,
        ...ownerReport(cafe, summary, await topDishes(cafe._id, day)),
      });
      sent += 1;
    } catch (err) {
      failed += 1;
      console.error(`[daily reports] owner email not sent: ${err.message}`);
    }
  }
  return { sent, failed };
}

// For the ScanServe operator (ADMIN_EMAILS): who signed up in the last day, and how all cafés
// are doing.
async function sendAdminReport(day) {
  if (env.ADMIN_EMAILS.length === 0) return 0;
  const now = Date.now();
  const since = new Date(now - DAY_MS);
  const [cafes, ordersToday] = await Promise.all([
    Restaurant.find().select('name slug createdAt planEndsAt isSuspended'),
    Order.countDocuments({ businessDate: day, status: mongoose.trusted({ $ne: 'cancelled' }) }),
  ]);
  const newCafes = cafes.filter((cafe) => cafe.createdAt >= since);
  const owners = await Staff.find({
    restaurantId: mongoose.trusted({ $in: newCafes.map((cafe) => cafe._id) }),
  }).select('restaurantId name email');
  const endingSoon = cafes.filter(
    (cafe) =>
      cafe.isPlanActive() && cafe.planEndsAt && cafe.planEndsAt.getTime() - now < 3 * DAY_MS,
  );
  const stopped = cafes.filter((cafe) => !cafe.isPlanActive());

  const lines = [
    ['New cafés today', String(newCafes.length)],
    ...newCafes.map((cafe) => {
      const owner = owners.find((item) => String(item.restaurantId) === cafe.id);
      return [
        `New: ${cafe.name}`,
        `/m/${cafe.slug} · ${owner ? `${owner.name}, ${owner.email}` : 'no owner'}`,
      ];
    }),
    ['All cafés', String(cafes.length)],
    ['Orders today (all cafés)', String(ordersToday)],
    ['Plans ending within 3 days', endingSoon.map((cafe) => cafe.name).join(', ') || 'none'],
    ['Ended or paused', String(stopped.length)],
  ];
  const email = {
    subject: `ScanServe ${day}: ${newCafes.length} new cafés, ${ordersText(ordersToday)}`,
    ...asEmail(`ScanServe daily report · ${day}`, lines, 'Manage cafés on the admin page.'),
  };
  let sent = 0;
  let failed = 0;
  for (const to of env.ADMIN_EMAILS) {
    try {
      await sendEmail({ to, ...email });
      sent += 1;
    } catch (err) {
      failed += 1;
      console.error(`[daily reports] admin email not sent: ${err.message}`);
    }
  }
  return { sent, failed };
}

// The nightly job: runs once per business day, whatever triggers it how many times. If every
// email failed (for example Brevo refusing the server), the day is not marked done, so the job
// can simply be run again once the problem is fixed.
export async function runDailyReports() {
  if (!isEmailEnabled) return { status: 'email-not-configured' };
  const day = businessDate();
  const runId = `daily-reports:${day}`;
  try {
    await JobRun.create({ _id: runId });
  } catch (err) {
    if (err.code === 11000) return { status: 'already-sent', day };
    throw err;
  }
  const owners = await sendOwnerReports(day);
  const admins = await sendAdminReport(day);
  const failed = owners.failed + admins.failed;
  const isNothingSent = owners.sent + admins.sent === 0;
  if (failed > 0 && isNothingSent) await JobRun.deleteOne({ _id: runId });
  return {
    status: failed > 0 && isNothingSent ? 'failed' : 'sent',
    day,
    ownerEmails: owners.sent,
    adminEmails: admins.sent,
    failed,
  };
}
