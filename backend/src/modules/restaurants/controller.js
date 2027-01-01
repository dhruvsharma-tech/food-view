import { getPartnerRestaurant, saveRestaurantProfile, setRestaurantOpen } from './service.js';

export async function mine(req, res) {
  res.json({ restaurant: await getPartnerRestaurant(req.user.id) });
}

export async function updateMine(req, res) {
  res.json({ restaurant: await saveRestaurantProfile(req.user.id, req.body) });
}

export async function updateById(req, res) {
  res.json({ restaurant: await saveRestaurantProfile(req.user.id, req.body, req.params.id) });
}

export async function updateOpen(req, res) {
  res.json({ restaurant: await setRestaurantOpen(req.user.id, req.body.isOpen) });
}
