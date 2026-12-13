import { Restaurant } from '../models/Restaurant.js';
import { assertOwnPhoto, removeReplacedPhoto } from '../services/photo.service.js';
import { listBlockedDevices, setupStatus, unblockDevice } from '../services/restaurant.service.js';
import { AppError } from '../utils/AppError.js';

// The café is always the one in the owner's token, never an id from the request.
export async function updateRestaurant(req, res) {
  const { restaurantId } = req.auth;
  const changes = req.valid.body;
  assertOwnPhoto(changes.coverPhoto, restaurantId, 'cover', 'coverPhoto');
  assertOwnPhoto(changes.logo, restaurantId, 'logo', 'logo');

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) throw new AppError(404, 'RESTAURANT_NOT_FOUND', 'Café not found.');

  const oldCover = restaurant.coverPhoto?.toObject();
  const oldLogo = restaurant.logo?.toObject();
  restaurant.set(changes);
  await restaurant.save();
  if ('coverPhoto' in changes) removeReplacedPhoto(oldCover, changes.coverPhoto);
  if ('logo' in changes) removeReplacedPhoto(oldLogo, changes.logo);
  res.json({ restaurant: restaurant.toPublic() });
}

// GET /api/restaurant/setup — the owner's first-day checklist.
export async function getSetupStatus(req, res) {
  res.json(await setupStatus(req.auth.restaurantId));
}

// GET /api/restaurant/blocked-phones
export async function getBlockedPhones(req, res) {
  res.json({ phones: await listBlockedDevices(req.auth.restaurantId) });
}

// DELETE /api/restaurant/blocked-phones/:id
export async function deleteBlockedPhone(req, res) {
  await unblockDevice(req.auth.restaurantId, req.valid.params.id);
  res.status(204).end();
}
