import { Router } from 'express';
import { postDailyReports, requireJobSecret } from '../controllers/jobs.controller.js';

// Scheduled jobs (see .github/workflows/daily-reports.yml). Secret header only, no login.
const router = Router();

router.post('/daily-reports', requireJobSecret, postDailyReports);

export default router;
