import { Router } from 'express';
import {
  getCafes,
  patchCafePlan,
  postResetOwnerPassword,
} from '../controllers/admin.controller.js';
import { passwordChangeLimiter } from '../middleware/rateLimit.js';
import { requireAdmin } from '../middleware/requireAdmin.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { resetOwnerPasswordSchema, updateCafePlanSchema } from '../validators/admin.validators.js';
import { idParamsSchema } from '../validators/common.js';

// The ScanServe operator's page: every café, plans and password resets. Owner login + an email
// listed in ADMIN_EMAILS; everyone else gets 404.
const router = Router();

router.use(requireAuth, requireAdmin);
router.get('/cafes', getCafes);
router.patch(
  '/cafes/:id',
  validate({ params: idParamsSchema, body: updateCafePlanSchema }),
  patchCafePlan,
);
// Wrong admin passwords count towards the same per-owner limit as Change password.
router.post(
  '/cafes/:id/reset-password',
  validate({ params: idParamsSchema, body: resetOwnerPasswordSchema }),
  passwordChangeLimiter,
  postResetOwnerPassword,
);

export default router;
