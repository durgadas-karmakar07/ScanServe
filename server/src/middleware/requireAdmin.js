import { AppError } from '../utils/AppError.js';

// Admin routes (the ScanServe operator only). Runs after requireAuth. Anyone else gets the same
// 404 as an unknown route, so the admin API does not show that it exists.
export function requireAdmin(req, res, next) {
  if (!req.staff?.isAdmin()) throw new AppError(404, 'NOT_FOUND', 'Route not found');
  next();
}
