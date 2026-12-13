import { buildSummary } from '../services/summary.service.js';

// GET /api/orders/summary — the numbers on the owner's dashboard, for the token's café only.
export async function getOrderSummary(req, res) {
  res.json(await buildSummary(req.auth.restaurantId));
}
