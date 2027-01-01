import { AppError } from '../../lib/errors.js';
import { getPrisma } from '../../lib/prisma.js';

const dishInclude = {
  category: true,
  media: { orderBy: { sortOrder: 'asc' } },
  restaurant: { select: { id: true, name: true, logoUrl: true } },
};

async function ownedRestaurant(userId) {
  const restaurant = await getPrisma().restaurant.findUnique({ where: { ownerId: userId }, select: { id: true } });
  if (!restaurant) throw new AppError(409, 'RESTAURANT_SETUP_REQUIRED', 'Finish restaurant setup before managing dishes.');
  return restaurant;
}

function dishData(input) {
  const { priceRupees, media, ...fields } = input;
  return { fields: { ...fields, pricePaise: Math.round(priceRupees * 100) }, media };
}

export async function listDishes() {
  return getPrisma().dish.findMany({
    where: { isPublished: true, isArchived: false },
    include: dishInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    take: 100,
  });
}

export async function getCategories() {
  return getPrisma().category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });
}

export async function listPartnerDishes(userId) {
  const restaurant = await ownedRestaurant(userId);
  return getPrisma().dish.findMany({
    where: { restaurantId: restaurant.id, isArchived: false },
    include: dishInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
  });
}

export async function createDish(userId, input) {
  const restaurant = await ownedRestaurant(userId);
  const { fields, media } = dishData(input);
  return getPrisma().dish.create({
    data: { ...fields, restaurantId: restaurant.id, media: { create: media } },
    include: dishInclude,
  });
}

export async function updateDish(userId, dishId, input) {
  const restaurant = await ownedRestaurant(userId);
  const prisma = getPrisma();
  const existing = await prisma.dish.findUnique({ where: { id: dishId }, select: { restaurantId: true, isArchived: true } });
  if (!existing || existing.isArchived) throw new AppError(404, 'DISH_NOT_FOUND', 'Dish not found.');
  if (existing.restaurantId !== restaurant.id) throw new AppError(403, 'FORBIDDEN', 'You can only edit dishes from your own restaurant.');

  const { media, priceRupees, ...fields } = input;
  const data = { ...fields };
  if (priceRupees !== undefined) data.pricePaise = Math.round(priceRupees * 100);
  if (media !== undefined) data.media = { deleteMany: {}, create: media };
  return prisma.dish.update({ where: { id: dishId }, data, include: dishInclude });
}

export async function archiveDish(userId, dishId) {
  const restaurant = await ownedRestaurant(userId);
  const prisma = getPrisma();
  const existing = await prisma.dish.findUnique({ where: { id: dishId }, select: { restaurantId: true, isArchived: true } });
  if (!existing || existing.isArchived) throw new AppError(404, 'DISH_NOT_FOUND', 'Dish not found.');
  if (existing.restaurantId !== restaurant.id) throw new AppError(403, 'FORBIDDEN', 'You can only archive dishes from your own restaurant.');
  await prisma.dish.update({ where: { id: dishId }, data: { isArchived: true, isPublished: false } });
  return { archived: true };
}
