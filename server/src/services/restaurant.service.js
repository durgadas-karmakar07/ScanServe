import mongoose from 'mongoose';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { MAX_BLOCKED_DEVICES, Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/AppError.js';

// Blocks a phone from ordering at this café (from the kitchen's Cancel). Blocking the same phone
// twice keeps one entry; only the newest MAX_BLOCKED_DEVICES are kept.
export async function blockDevice(restaurantId, deviceId, name) {
  await Restaurant.updateOne(
    { _id: restaurantId, 'blockedDevices.deviceId': mongoose.trusted({ $ne: deviceId }) },
    {
      $push: {
        blockedDevices: {
          $each: [{ deviceId, name, blockedAt: new Date() }],
          $slice: -MAX_BLOCKED_DEVICES,
        },
      },
    },
  );
}

// What the owner sees: the customer's name and when; never the device ID itself, which is the
// customer's key to their own orders.
export async function listBlockedDevices(restaurantId) {
  const restaurant = await Restaurant.findById(restaurantId).select('blockedDevices');
  if (!restaurant) throw new AppError(404, 'RESTAURANT_NOT_FOUND', 'Café not found.');
  return restaurant.blockedDevices
    .map((entry) => ({ id: entry.id, name: entry.name, blockedAt: entry.blockedAt }))
    .reverse();
}

export async function unblockDevice(restaurantId, entryId) {
  const result = await Restaurant.updateOne(
    { _id: restaurantId },
    { $pull: { blockedDevices: { _id: entryId } } },
  );
  if (result.modifiedCount === 0) {
    throw new AppError(404, 'BLOCKED_PHONE_NOT_FOUND', 'This phone is not blocked.');
  }
}

// For the owner's first-day checklist: how many dishes, and whether any order ever came in.
export async function setupStatus(restaurantId) {
  const [dishCount, firstOrder] = await Promise.all([
    MenuItem.countDocuments({ restaurantId }),
    Order.exists({ restaurantId }),
  ]);
  return { dishCount, hasOrders: Boolean(firstOrder) };
}
