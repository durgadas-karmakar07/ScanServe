import { Restaurant } from '../models/Restaurant.js';
import { AppError } from '../utils/AppError.js';

// The owner routes that run the café (menu, orders, settings, photos, alerts) close when the
// ScanServe plan has ended or ScanServe paused the café. The owner can still log in, open the
// Plan page and pay (/api/billing); everything opens again as soon as Razorpay confirms the
// payment, and no data is lost. Runs after requireAuth.
export async function requireActivePlan(req, res, next) {
  const restaurant = await Restaurant.findById(req.auth.restaurantId).select(
    'planEndsAt isSuspended',
  );
  if (!restaurant) {
    throw new AppError(401, 'UNAUTHORIZED', 'Your session has ended. Please log in again.');
  }
  if (!restaurant.isPlanActive()) {
    throw new AppError(
      402,
      'PLAN_ENDED',
      restaurant.isSuspended
        ? 'Your café is paused by ScanServe. Please email us.'
        : 'Your ScanServe plan has ended. Choose a plan to open your café again.',
    );
  }
  next();
}
