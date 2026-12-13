import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  login,
  logoutEverywhere,
  me,
  register,
  resetPasswordWithCode,
} from '../controllers/auth.controller.js';
import {
  authIpLimiter,
  authLimiter,
  passwordChangeLimiter,
  resetCodeEmailLimiter,
  resetCodeIpLimiter,
  signupIpLimiter,
} from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.validators.js';

const router = Router();

router.post(
  '/register',
  authIpLimiter,
  signupIpLimiter,
  authLimiter,
  validate({ body: registerSchema }),
  register,
);
router.post('/login', authIpLimiter, authLimiter, validate({ body: loginSchema }), login);
router.get('/me', requireAuth, me);
// Ends every login of this owner on every device (Rules.md section 5: tokenVersion).
router.post('/logout-all', requireAuth, logoutEverywhere);
// The form is checked first, so only wrong current passwords count towards the limit.
router.post(
  '/change-password',
  requireAuth,
  validate({ body: changePasswordSchema }),
  passwordChangeLimiter,
  changePassword,
);
// Forgot password: emails a 6-digit code (limited per email and per network)...
router.post(
  '/forgot-password',
  resetCodeIpLimiter,
  validate({ body: forgotPasswordSchema }),
  resetCodeEmailLimiter,
  forgotPassword,
);
// ...then the code and a new password. Wrong codes count like wrong passwords at login.
router.post(
  '/reset-password',
  authIpLimiter,
  authLimiter,
  validate({ body: resetPasswordSchema }),
  resetPasswordWithCode,
);

export default router;
