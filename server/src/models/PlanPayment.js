import mongoose from 'mongoose';

// One payment page that a café owner opened to pay for a ScanServe plan (Razorpay Payment Link
// on ScanServe's own account). It becomes 'paid' only when Razorpay itself says the full amount
// was paid, and the plan time is added in the same step, once (see billing.service.js).
// 'expired': Razorpay closed the page unpaid.
const planPaymentSchema = new mongoose.Schema(
  {
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    planId: { type: String, required: true },
    // Whole rupees and days, copied from the plan when the page was made, so a later price
    // change never changes what this payment was for.
    amount: { type: Number, required: true },
    days: { type: Number, required: true },
    linkId: { type: String, required: true },
    url: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'paid', 'expired'], default: 'pending' },
    paymentId: { type: String, default: null },
    paidAt: { type: Date, default: null },
    // The café's plan end date right after this payment was added.
    planEndsAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

planPaymentSchema.index({ restaurantId: 1, createdAt: -1 });
planPaymentSchema.index({ status: 1, createdAt: -1 });
planPaymentSchema.index({ linkId: 1 }, { unique: true });

planPaymentSchema.methods.toOwner = function toOwner() {
  return {
    id: this.id,
    planId: this.planId,
    amount: this.amount,
    status: this.status,
    paidAt: this.paidAt,
    planEndsAt: this.planEndsAt,
  };
};

export const PlanPayment = mongoose.model('PlanPayment', planPaymentSchema);
