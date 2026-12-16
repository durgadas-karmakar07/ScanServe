import { Router } from 'express';
import {
  createOrder,
  getMyOpenOrders,
  getMyOrder,
  markMyOrderPaid,
} from '../controllers/order.controller.js';
import { customerCheckOnline, customerPayOnline } from '../controllers/onlinePayment.controller.js';
import { getPublicMenu } from '../controllers/public.controller.js';
import {
  onlinePaymentLimiter,
  orderDeviceLimiter,
  orderIpLimiter,
} from '../middleware/rateLimit.js';
import { requireDevice } from '../middleware/requireDevice.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validators/common.js';
import { payOrderSchema, placeOrderSchema } from '../validators/order.validators.js';
import { slugParamsSchema } from '../validators/public.validators.js';

const router = Router();

// Keep /:slug/menu first: a café whose link is "orders" still gets its menu at
// /api/public/orders/menu instead of that path being read as an order id.
router.get('/:slug/menu', validate({ params: slugParamsSchema }), getPublicMenu);

// The IP limit runs before the device check so unknown device IDs are counted too; the
// per-device limit needs the checked device.
router.post(
  '/:slug/orders',
  orderIpLimiter,
  requireDevice,
  orderDeviceLimiter,
  validate({ params: slugParamsSchema, body: placeOrderSchema }),
  createOrder,
);

// This phone's open orders at the café, for the links on the menu.
router.get(
  '/:slug/orders/mine',
  requireDevice,
  validate({ params: slugParamsSchema }),
  getMyOpenOrders,
);

router.get('/orders/:id', requireDevice, validate({ params: idParamsSchema }), getMyOrder);

// Pay after eating: the phone that placed the order says it paid (UPI or cash).
router.post(
  '/orders/:id/paid',
  requireDevice,
  validate({ params: idParamsSchema, body: payOrderSchema }),
  markMyOrderPaid,
);

// Online payment through the café's own Razorpay (only when the café turned it on).
router.post(
  '/orders/:id/pay-online',
  requireDevice,
  onlinePaymentLimiter,
  validate({ params: idParamsSchema }),
  customerPayOnline,
);
router.post(
  '/orders/:id/check-online',
  requireDevice,
  onlinePaymentLimiter,
  validate({ params: idParamsSchema }),
  customerCheckOnline,
);

export default router;
