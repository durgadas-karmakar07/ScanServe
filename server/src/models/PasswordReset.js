import mongoose from 'mongoose';

// A "Forgot password" code waiting to be used: one per owner (a new request replaces it). Only
// a keyed hash of the 6-digit code is stored. MongoDB deletes it when it expires (TTL index).
const passwordResetSchema = new mongoose.Schema(
  {
    staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true, unique: true },
    codeHash: { type: String, required: true },
    // Wrong codes typed so far; after MAX_CODE_ATTEMPTS the code no longer works.
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PasswordReset = mongoose.model('PasswordReset', passwordResetSchema);
