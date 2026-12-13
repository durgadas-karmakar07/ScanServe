import { Router } from 'express';
import {
  deleteBlockedPhone,
  getBlockedPhones,
  getSetupStatus,
  updateRestaurant,
} from '../controllers/restaurant.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validators/common.js';
import { updateRestaurantSchema } from '../validators/restaurant.validators.js';

const router = Router();

router.use(requireAuth);
router.patch('/', validate({ body: updateRestaurantSchema }), updateRestaurant);
router.get('/setup', getSetupStatus);
router.get('/blocked-phones', getBlockedPhones);
router.delete('/blocked-phones/:id', validate({ params: idParamsSchema }), deleteBlockedPhone);

export default router;
