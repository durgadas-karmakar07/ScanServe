import { listCafes, resetOwnerPassword, updateCafePlan } from '../services/admin.service.js';

// GET /api/admin/cafes
export async function getCafes(req, res) {
  res.json({ cafes: await listCafes() });
}

// PATCH /api/admin/cafes/:id — more days, no end date, or pause / unpause.
export async function patchCafePlan(req, res) {
  const cafe = await updateCafePlan(req.valid.params.id, req.valid.body);
  console.info(`[admin] plan changed for café ${cafe.slug}`);
  res.json({ cafe });
}

// POST /api/admin/cafes/:id/reset-password — answers with the temporary password once; it is
// never stored in plain text and must not be cached anywhere on the way.
export async function postResetOwnerPassword(req, res) {
  const result = await resetOwnerPassword({
    adminStaffId: req.auth.staffId,
    adminPassword: req.valid.body.adminPassword,
    cafeId: req.valid.params.id,
  });
  console.info(`[admin] password reset for café ${req.valid.params.id}`);
  res.set('Cache-Control', 'no-store');
  res.json(result);
}
