import { Router } from 'express';
import {
  deleteBlockedPhone,
  getBlockedPhones,
  getSetupStatus,
  updateRestaurant,
} from '../controllers/restaurant.controller.js';
import {
  deleteRazorpay,
  patchRazorpay,
  putRazorpay,
} from '../controllers/onlinePayment.controller.js';
import { requireActivePlan } from '../middleware/requireActivePlan.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { passwordChangeLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validators/common.js';
import { onlinePaymentToggleSchema, razorpayKeysSchema } from '../validators/payment.validators.js';
import { updateRestaurantSchema } from '../validators/restaurant.validators.js';

const router = Router();

// A café whose plan ended is locked until it pays (requireActivePlan).
router.use(requireAuth, requireActivePlan);
router.patch('/', validate({ body: updateRestaurantSchema }), updateRestaurant);
router.get('/setup', getSetupStatus);
router.get('/blocked-phones', getBlockedPhones);
router.delete('/blocked-phones/:id', validate({ params: idParamsSchema }), deleteBlockedPhone);

// The café's own Razorpay account for online payments. Wrong keys count like wrong passwords.
router.put('/razorpay', validate({ body: razorpayKeysSchema }), passwordChangeLimiter, putRazorpay);
router.patch('/razorpay', validate({ body: onlinePaymentToggleSchema }), patchRazorpay);
router.delete('/razorpay', deleteRazorpay);

export default router;
