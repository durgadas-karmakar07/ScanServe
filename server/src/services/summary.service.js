import mongoose from 'mongoose';
import { OPEN_PAYMENT_CHECKS, Order } from '../models/Order.js';
import { businessDate, businessDayRange } from './counter.service.js';

// The numbers on the owner's dashboard (GET /api/orders/summary) and in the nightly report. "Today" is the café's
// business day (Asia/Kolkata), the same day that order numbers use. Orders today count orders
// placed today; money collected today counts orders PAID today (by paidAt), so cash taken today
// for yesterday's unpaid order is in today's total. A payment the owner checked and found
// missing ("Not received") is left out of the money. Open counts (waiting in the kitchen, ready
// but unpaid, payments to check or not received) cover every day.
export async function buildSummary(cafeId) {
  // Aggregation pipelines are not cast by Mongoose, so the id is cast by hand.
  const restaurantId = new mongoose.Types.ObjectId(String(cafeId));
  const today = businessDate();
  const { start, end } = businessDayRange(today);
  const [[placed], paidByMethod, [open], checks] = await Promise.all([
    Order.aggregate([
      { $match: { restaurantId, businessDate: today } },
      {
        $group: {
          _id: null,
          orders: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          restaurantId,
          status: 'paid',
          paidAt: { $gte: start, $lt: end },
          paymentCheck: { $ne: 'missing' },
        },
      },
      { $group: { _id: '$paymentMethod', amount: { $sum: '$total' } } },
    ]),
    Order.aggregate([
      { $match: { restaurantId, status: { $in: ['new', 'ready'] } } },
      {
        $group: {
          _id: null,
          newCount: { $sum: { $cond: [{ $eq: ['$status', 'new'] }, 1, 0] } },
          readyCount: { $sum: { $cond: [{ $eq: ['$status', 'ready'] }, 1, 0] } },
          unpaidAmount: { $sum: { $cond: [{ $eq: ['$status', 'ready'] }, '$total', 0] } },
        },
      },
    ]),
    Order.aggregate([
      { $match: { restaurantId, status: 'paid', paymentCheck: { $in: OPEN_PAYMENT_CHECKS } } },
      { $group: { _id: '$paymentCheck', count: { $sum: 1 }, amount: { $sum: '$total' } } },
    ]),
  ]);
  const paidWith = (method) => paidByMethod.find((row) => row._id === method)?.amount ?? 0;
  const checkRow = (check) => checks.find((row) => row._id === check) ?? { count: 0, amount: 0 };
  const cashAmount = paidWith('cash');
  const upiAmount = paidWith('upi');
  // Paid through the café's Razorpay, confirmed by Razorpay.
  const onlineAmount = paidWith('online');
  return {
    businessDate: today,
    today: {
      orders: placed?.orders ?? 0,
      cancelled: placed?.cancelled ?? 0,
      paidAmount: cashAmount + upiAmount + onlineAmount,
      cashAmount,
      upiAmount,
      onlineAmount,
    },
    open: {
      newCount: open?.newCount ?? 0,
      readyCount: open?.readyCount ?? 0,
      unpaidAmount: open?.unpaidAmount ?? 0,
      toCheckCount: checkRow('pending').count,
      toCheckAmount: checkRow('pending').amount,
      missingCount: checkRow('missing').count,
      missingAmount: checkRow('missing').amount,
    },
  };
}
