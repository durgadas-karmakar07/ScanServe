import mongoose from 'mongoose';
import { photoUrl } from '../utils/cloudinary.js';
import { photoSchema } from './photoSchema.js';

const restaurantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    // Public part of the customer menu URL: /m/<slug>
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 40,
    },
    // One line under the name on the customer menu, e.g. "Home-style Bengali food".
    tagline: { type: String, trim: true, maxlength: 80, default: '' },
    upiId: { type: String, required: true, trim: true, maxlength: 321 },
    isAcceptingOrders: { type: Boolean, default: true },
    coverPhoto: { type: photoSchema, default: null },
    logo: { type: photoSchema, default: null },
    // ScanServe plan: the free trial or paid time ends here. null means no end date (cafés from
    // before plans existed, or set by the admin). After it, customers can see the menu but not
    // order; the owner keeps every page and all data.
    planEndsAt: { type: Date, default: null },
    // Paused by the admin (for example, not paid): same effect as a plan that ended.
    isSuspended: { type: Boolean, default: false },
    // The nightly report email to the owner (Settings switch).
    isDailyReportOn: { type: Boolean, default: true },
    // Phones the owner blocked from ordering here (fake or prank orders), newest last, at most
    // MAX_BLOCKED_DEVICES. The device ID never leaves the server; the owner sees the name and
    // date and unblocks by the entry's own id.
    blockedDevices: {
      type: [
        {
          deviceId: { type: String, required: true },
          name: { type: String, default: '' },
          blockedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const MAX_BLOCKED_DEVICES = 100;

restaurantSchema.methods.isDeviceBlocked = function isDeviceBlocked(deviceId) {
  return this.blockedDevices.some((entry) => entry.deviceId === deviceId);
};

restaurantSchema.methods.isPlanActive = function isPlanActive(now = new Date()) {
  return !this.isSuspended && (!this.planEndsAt || this.planEndsAt > now);
};

// Customers can order only when the owner takes orders and the café's plan is active.
restaurantSchema.methods.canTakeOrders = function canTakeOrders() {
  return this.isAcceptingOrders && this.isPlanActive();
};

// What customers see on the public menu: no UPI ID until they pay (step 1.7), no ids, and no
// plan details (an ended plan simply looks like "not taking orders").
restaurantSchema.methods.toCustomer = function toCustomer() {
  return {
    name: this.name,
    slug: this.slug,
    tagline: this.tagline,
    isAcceptingOrders: this.canTakeOrders(),
    coverUrl: photoUrl(this.coverPhoto, 'cover'),
    logoUrl: photoUrl(this.logo, 'logo'),
  };
};

// What the owner sees. Only these fields ever leave the server. isAcceptingOrders is the
// owner's own switch here; plan says whether ScanServe lets the café take orders.
restaurantSchema.methods.toPublic = function toPublic() {
  return {
    id: this.id,
    ...this.toCustomer(),
    isAcceptingOrders: this.isAcceptingOrders,
    upiId: this.upiId,
    isDailyReportOn: this.isDailyReportOn,
    plan: {
      endsAt: this.planEndsAt,
      isSuspended: this.isSuspended,
      isActive: this.isPlanActive(),
    },
  };
};

export const Restaurant = mongoose.model('Restaurant', restaurantSchema);
