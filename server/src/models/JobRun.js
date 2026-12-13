import mongoose from 'mongoose';

// One document per finished scheduled job run, e.g. 'daily-reports:2026-12-13', so a repeated
// trigger (a retry, a second click) never sends the same reports twice. Deleted after 40 days.
const jobRunSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    at: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

jobRunSchema.index({ at: 1 }, { expireAfterSeconds: 40 * 24 * 60 * 60 });

export const JobRun = mongoose.model('JobRun', jobRunSchema);
