import { Router } from 'express';
import {
  cancelOrder,
  checkOrderPayment,
  getKitchenOrders,
  markOrderPaid,
  markOrderReady,
} from '../controllers/order.controller.js';
import { ownerCheckOnline } from '../controllers/onlinePayment.controller.js';
import { getOrderSummary } from '../controllers/summary.controller.js';
import { requireActivePlan } from '../middleware/requireActivePlan.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validators/common.js';
import {
  cancelOrderSchema,
  kitchenOrdersQuerySchema,
  payOrderSchema,
  paymentCheckSchema,
} from '../validators/order.validators.js';

// The kitchen screen and the unpaid list (owner login). Customers use /api/public instead.
const router = Router();

// A café whose plan ended is locked until it pays (requireActivePlan).
router.use(requireAuth, requireActivePlan);
router.get('/', validate({ query: kitchenOrdersQuerySchema }), getKitchenOrders);
// Before '/:id/...' routes; there is no GET /:id, so 'summary' cannot be read as an id.
router.get('/summary', getOrderSummary);
router.patch('/:id/ready', validate({ params: idParamsSchema }), markOrderReady);
router.patch(
  '/:id/cancel',
  validate({ params: idParamsSchema, body: cancelOrderSchema }),
  cancelOrder,
);
router.patch(
  '/:id/mark-paid',
  validate({ params: idParamsSchema, body: payOrderSchema }),
  markOrderPaid,
);
router.patch(
  '/:id/payment-check',
  validate({ params: idParamsSchema, body: paymentCheckSchema }),
  checkOrderPayment,
);

router.post('/:id/check-online', validate({ params: idParamsSchema }), ownerCheckOnline);

export default router;
