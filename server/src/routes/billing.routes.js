import { Router } from 'express';
import { getBillingStatus, postCheckout } from '../controllers/billing.controller.js';
import { billingLimiter } from '../middleware/rateLimit.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { checkoutSchema } from '../validators/billing.validators.js';

// The café paying ScanServe for its plan (owner login). Open even when the plan has ended:
// this is how a locked café opens again.
const router = Router();

router.use(requireAuth, billingLimiter);
router.get('/', getBillingStatus);
router.post('/checkout', validate({ body: checkoutSchema }), postCheckout);

export default router;
