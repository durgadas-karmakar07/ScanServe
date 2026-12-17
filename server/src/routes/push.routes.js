import { Router } from 'express';
import {
  deleteSubscription,
  getPublicKey,
  postSubscription,
  postTestAlert,
} from '../controllers/push.controller.js';
import { requireActivePlan } from '../middleware/requireActivePlan.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { subscriptionSchema, unsubscribeSchema } from '../validators/push.validators.js';

// New-order alerts on the owner's devices (web push). Owner login only.
const router = Router();

// A café whose plan ended is locked until it pays (requireActivePlan).
router.use(requireAuth, requireActivePlan);
router.get('/public-key', getPublicKey);
router.post('/subscriptions', validate({ body: subscriptionSchema }), postSubscription);
router.delete('/subscriptions', validate({ body: unsubscribeSchema }), deleteSubscription);
router.post('/test', validate({ body: unsubscribeSchema }), postTestAlert);

export default router;
