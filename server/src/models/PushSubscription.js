import mongoose from 'mongoose';

// A browser (phone, tablet, laptop) where an owner turned on new-order alerts. The endpoint is
// the push service address the browser gave us (Google, Mozilla, Apple or Microsoft); the keys
// encrypt the alert so only that browser can read it.
const pushSubscriptionSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
    endpoint: { type: String, required: true, unique: true, maxlength: 1000 },
    keys: {
      p256dh: { type: String, required: true, maxlength: 200 },
      auth: { type: String, required: true, maxlength: 50 },
    },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

export const PushSubscription = mongoose.model('PushSubscription', pushSubscriptionSchema);
