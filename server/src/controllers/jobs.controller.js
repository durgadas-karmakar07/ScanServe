import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { runDailyReports } from '../services/report.service.js';
import { AppError } from '../utils/AppError.js';

const digest = (value) => crypto.createHash('sha256').update(String(value)).digest();

// Scheduled jobs are started from outside (GitHub Actions) with the secret in X-Job-Secret.
// Without JOB_SECRET, or with a wrong one, the route looks like it does not exist.
export function requireJobSecret(req, res, next) {
  const given = req.get('x-job-secret');
  if (!env.JOB_SECRET || !given || !crypto.timingSafeEqual(digest(given), digest(env.JOB_SECRET))) {
    throw new AppError(404, 'NOT_FOUND', 'Route not found');
  }
  next();
}

// POST /api/jobs/daily-reports — the owners' nightly emails and the operator's report.
export async function postDailyReports(req, res) {
  const result = await runDailyReports();
  console.info(`[daily reports] ${JSON.stringify(result)}`);
  res.json(result);
}
