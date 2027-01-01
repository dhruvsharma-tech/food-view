import { AppError } from '../../lib/errors.js';
import { getPrisma } from '../../lib/prisma.js';
import { isRestaurantAcceptingOrders } from './availability.js';

function slugify(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 160);
}

export async function getPartnerRestaurant(userId) {
  const restaurant = await getPrisma().restaurant.findUnique({
    where: { ownerId: userId },
    include: { hours: { orderBy: { weekday: 'asc' } } },
  });
  return restaurant ? { ...restaurant, acceptingOrders: isRestaurantAcceptingOrders(restaurant) } : null;
}

export async function saveRestaurantProfile(userId, input, restaurantId) {
  const prisma = getPrisma();
  const existing = restaurantId
    ? await prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { id: true, ownerId: true, slug: true } })
    : await prisma.restaurant.findUnique({ where: { ownerId: userId }, select: { id: true, ownerId: true, slug: true } });
  if (restaurantId && !existing) throw new AppError(404, 'RESTAURANT_NOT_FOUND', 'Restaurant not found.');
  if (existing && existing.ownerId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You can only edit your own restaurant.');
  }

  const slug = existing?.slug ?? `${slugify(input.name) || 'restaurant'}-${userId.slice(-6).toLowerCase()}`;
  const data = {
    name: input.name,
    slug,
    description: input.description,
    address: input.address,
    city: input.city,
    latitude: input.latitude,
    longitude: input.longitude,
    logoUrl: input.logoUrl || null,
    defaultPrepMinutes: input.defaultPrepMinutes,
    isOpen: input.isOpen,
  };

  const restaurant = await prisma.$transaction(async (tx) => {
    const record = existing
      ? await tx.restaurant.update({ where: { id: existing.id }, data })
      : await tx.restaurant.create({ data: { ...data, ownerId: userId } });
    await tx.$executeRaw`UPDATE "Restaurant" SET "location" = ST_SetSRID(ST_MakePoint(${input.longitude}, ${input.latitude}), 4326)::geography WHERE "id" = ${record.id}`;
    if (input.hours) {
      await tx.operatingHours.deleteMany({ where: { restaurantId: record.id } });
      await tx.operatingHours.createMany({ data: input.hours.map((hours) => ({ ...hours, restaurantId: record.id })) });
    }
    return tx.restaurant.findUnique({ where: { id: record.id }, include: { hours: { orderBy: { weekday: 'asc' } } } });
  });
  return { ...restaurant, acceptingOrders: isRestaurantAcceptingOrders(restaurant) };
}

export async function setRestaurantOpen(userId, isOpen) {
  const result = await getPrisma().restaurant.updateMany({ where: { ownerId: userId }, data: { isOpen } });
  if (!result.count) throw new AppError(404, 'RESTAURANT_NOT_FOUND', 'Create your restaurant profile first.');
  return getPartnerRestaurant(userId);
}
