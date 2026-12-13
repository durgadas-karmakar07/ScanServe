import mongoose from 'mongoose';
import { Device } from '../models/Device.js';
import { MenuItem } from '../models/MenuItem.js';
import { OPEN_ORDER_STATUSES, Order } from '../models/Order.js';
import { Restaurant } from '../models/Restaurant.js';
import { emitToDevice, emitToKitchen } from '../socket/emit.js';
import { AppError } from '../utils/AppError.js';
import { businessDate, nextOrderNumber } from './counter.service.js';
import { notifyNewOrder } from './push.service.js';

// Rules.md section 5: at most 2 orders waiting per phone.
export const MAX_OPEN_ORDERS = 2;
// Long enough for one order to be saved; a lock left by a crash ends by itself.
const ORDER_LOCK_MS = 10_000;

// mongoose.set('sanitizeFilter', true) turns operators in filters into plain values, to stop
// injection from request data. Operators written here in code are marked as trusted.
const { trusted } = mongoose;

const joinNames = (names) =>
  names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

// One phone places one order at a time: this takes a short lock on the device, so a double
// tap or two tabs cannot create two orders or get past MAX_OPEN_ORDERS. Returns the lock's end
// time, which identifies this request's lock.
async function lockDevice(deviceId, now) {
  const lockUntil = new Date(now.getTime() + ORDER_LOCK_MS);
  const device = await Device.findOneAndUpdate(
    {
      deviceId,
      $or: [{ orderLockUntil: null }, { orderLockUntil: trusted({ $lte: now }) }],
    },
    { $set: { orderLockUntil: lockUntil } },
  );
  if (!device) {
    throw new AppError(
      409,
      'ORDER_IN_PROGRESS',
      'Your order is already being placed. Please wait a moment.',
    );
  }
  return lockUntil;
}

// Releases only this request's own lock: if it ran past ORDER_LOCK_MS and another request has
// since taken a new lock, that newer lock is left alone.
const unlockDevice = (deviceId, lockUntil) =>
  Device.updateOne({ deviceId, orderLockUntil: lockUntil }, { $set: { orderLockUntil: null } });

// Places an order from the customer's cart. Prices, names and the total always come from the
// menu in the database; the phone only says which dishes and how many. checkoutId (optional)
// makes a repeated tap safe: the same id returns the order already saved (isRepeat: true).
export async function placeOrder({ slug, deviceId, customerName, lines, checkoutId }) {
  const restaurant = await Restaurant.findOne({ slug });
  if (!restaurant) {
    throw new AppError(404, 'RESTAURANT_NOT_FOUND', 'This café was not found. Check the QR code.');
  }
  if (restaurant.isDeviceBlocked(deviceId)) {
    throw new AppError(
      403,
      'DEVICE_BLOCKED',
      'This café is not taking orders from this phone. Please order at the counter.',
    );
  }
  // Paused by the owner, or the café's ScanServe plan ended: customers see the same message.
  if (!restaurant.canTakeOrders()) {
    throw new AppError(409, 'NOT_ACCEPTING_ORDERS', 'This café is not taking orders right now.');
  }

  const now = new Date();
  const lockUntil = await lockDevice(deviceId, now);
  try {
    if (checkoutId) {
      const saved = await Order.findOne({ deviceId, checkoutId });
      if (saved) return { order: saved, restaurant, isRepeat: true };
    }

    // Counted per café: an unpaid order at another café does not block this one.
    const openOrders = await Order.countDocuments({
      restaurantId: restaurant._id,
      deviceId,
      status: trusted({ $in: OPEN_ORDER_STATUSES }),
    });
    if (openOrders >= MAX_OPEN_ORDERS) {
      throw new AppError(
        409,
        'TOO_MANY_OPEN_ORDERS',
        `You already have ${MAX_OPEN_ORDERS} orders waiting. Collect and pay for one before ordering again.`,
      );
    }

    const dishes = await MenuItem.find({
      _id: trusted({ $in: lines.map((line) => line.menuItemId) }),
      restaurantId: restaurant._id,
    });
    const dishById = new Map(dishes.map((dish) => [dish.id, dish]));
    if (lines.some((line) => !dishById.has(line.menuItemId))) {
      throw new AppError(
        409,
        'MENU_CHANGED',
        'Some dishes are no longer on the menu. We have updated it, so please check your order.',
      );
    }
    const soldOut = lines
      .map((line) => dishById.get(line.menuItemId))
      .filter((dish) => !dish.isAvailable);
    if (soldOut.length > 0) {
      const names = joinNames(soldOut.map((dish) => dish.name));
      throw new AppError(
        409,
        'ITEM_UNAVAILABLE',
        `Sorry, ${names} ${soldOut.length === 1 ? 'is' : 'are'} sold out. We have updated the menu, so please check your order.`,
      );
    }

    const items = lines.map((line) => {
      const dish = dishById.get(line.menuItemId);
      return { menuItemId: dish._id, name: dish.name, price: dish.price, qty: line.qty };
    });
    const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const date = businessDate(now);
    const orderNumber = await nextOrderNumber(restaurant._id, date);

    const order = await Order.create({
      restaurantId: restaurant._id,
      deviceId,
      customerName,
      orderNumber,
      businessDate: date,
      items,
      total,
      ...(checkoutId ? { checkoutId } : {}),
    });
    await Device.updateOne({ deviceId }, { $set: { name: customerName, lastSeenAt: now } });
    emitToKitchen(restaurant._id, 'order:new', order.toKitchen());
    // Phone alerts for the owner; in the background, so a slow push service never slows the order.
    notifyNewOrder(restaurant._id, order).catch((err) => {
      console.error(`[order alert] ${err.message}`);
    });
    return { order, restaurant, isRepeat: false };
  } finally {
    await unlockDevice(deviceId, lockUntil);
  }
}

// Rules.md section 5: the only status changes allowed are new -> ready -> paid and
// new|ready -> cancelled. Each target lists the statuses it may come from. Paying is allowed
// only once the order is ready (pay after eating).
const ALLOWED_FROM = {
  ready: ['new'],
  cancelled: ['new', 'ready'],
  paid: ['ready'],
};
const TIME_FIELD = { ready: 'readyAt', cancelled: 'cancelledAt', paid: 'paidAt' };
// Why a change was refused, by the order's current status.
const REFUSED_BECAUSE = {
  new: 'is not ready yet',
  ready: 'is already ready',
  paid: 'is already paid',
  cancelled: 'was cancelled',
};

// The live event for each status, sent to the café's kitchen screens and the customer's phone.
// Events only say "look again"; screens fetch the order itself over REST.
const EVENTS = {
  ready: (order) => ['order:ready', { orderId: order.id, orderNumber: order.orderNumber }],
  cancelled: (order) => ['order:cancelled', { orderId: order.id }],
  paid: (order) => [
    'order:paid',
    { orderId: order.id, paymentMethod: order.paymentMethod, paidMarkedBy: order.paidMarkedBy },
  ],
};

function announceStatus(order) {
  const [event, payload] = EVENTS[order.status](order);
  emitToKitchen(order.restaurantId, event, payload);
  emitToDevice(order.deviceId, event, payload);
}

// Every order status change goes through here. One atomic update that only matches allowed
// starting statuses, so a Ready and a Cancel tapped at the same moment cannot both win. Doing
// the same thing twice (a double tap) is harmless and returns the order unchanged.
// scope says whose order it must be, built in code from the login or the device, never from the
// request: { restaurantId } for the café, { deviceId } for the customer's phone.
// changes: extra fields for this change (paymentMethod and paidMarkedBy when paying).
// onlyFrom: a narrower list of starting statuses for one screen, e.g. the kitchen's Cancel is
// only for orders not made yet, so a stale Cancel cannot undo a Ready.
export async function changeOrderStatus({ orderId, status, scope, changes = {}, onlyFrom }) {
  const allowed = onlyFrom
    ? onlyFrom.filter((from) => ALLOWED_FROM[status].includes(from))
    : ALLOWED_FROM[status];
  const order = await Order.findOneAndUpdate(
    { _id: orderId, ...scope, status: trusted({ $in: allowed }) },
    { $set: { status, [TIME_FIELD[status]]: new Date(), ...changes } },
    { returnDocument: 'after' },
  );
  if (order) {
    announceStatus(order);
    return order;
  }

  // Nothing changed: the order is missing (or not theirs), already done, or not allowed.
  const current = await Order.findOne({ _id: orderId, ...scope });
  if (!current) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  if (current.status === status) return current;
  throw new AppError(
    409,
    'INVALID_STATUS_CHANGE',
    `Order #${current.orderNumber} ${REFUSED_BECAUSE[current.status]}.`,
  );
}

// The owner's check of a payment the customer marked on their phone. Pending can become
// received or missing ("Not received"); missing can become received when the customer pays
// after all. The order stays paid either way (Rules.md section 5 keeps the status rules), so a
// payment check never touches the kitchen. Repeating the same check is harmless.
const CHECK_ALLOWED_FROM = { received: ['pending', 'missing'], missing: ['pending'] };

export async function checkPayment({ orderId, restaurantId, result }) {
  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      restaurantId,
      status: 'paid',
      paymentCheck: trusted({ $in: CHECK_ALLOWED_FROM[result] }),
    },
    { $set: { paymentCheck: result, paymentCheckedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (order) {
    emitToKitchen(restaurantId, 'order:checked', { orderId: order.id, paymentCheck: result });
    return order;
  }

  const current = await Order.findOne({ _id: orderId, restaurantId });
  if (!current) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  if (current.paymentCheck === result) return current;
  throw new AppError(
    409,
    'INVALID_PAYMENT_CHECK',
    `Order #${current.orderNumber} has no payment waiting to be checked.`,
  );
}
