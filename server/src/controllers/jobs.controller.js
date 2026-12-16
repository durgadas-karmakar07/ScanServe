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

// POST /api/jobs/daily-reports — the owners' nightly emails and the operator's report. Any
// failed email answers 502, so the GitHub Actions run turns red (and GitHub emails the owner of
// the repository) instead of looking fine; email not set up answers 503.
export async function postDailyReports(req, res) {
  const result = await runDailyReports();
  console.info(`[daily reports] ${JSON.stringify(result)}`);
  const status = result.status === 'email-not-configured' ? 503 : result.failed > 0 ? 502 : 200;
  res.status(status).json(result);
}
