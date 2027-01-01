import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { disconnectPrisma, getPrisma } from '../src/lib/prisma.js';
import { isRestaurantAcceptingOrders } from '../src/modules/restaurants/availability.js';
import { createToken } from '../src/modules/auth/service.js';

const databaseConfigured = Boolean(process.env.DATABASE_URL && env.JWT_SECRET.length >= 32);
const databaseSuite = databaseConfigured ? describe : describe.skip;

describe('restaurant order availability in Asia/Kolkata', () => {
  const regularHours = [
    { weekday: 0, openTime: '09:00', closeTime: '17:00', isClosed: false },
    ...Array.from({ length: 6 }, (_value, index) => ({ weekday: index + 1, openTime: '09:00', closeTime: '17:00', isClosed: true })),
  ];

  it('closes just before opening and opens at the opening boundary', () => {
    const restaurant = { isOpen: true, hours: regularHours };
    expect(isRestaurantAcceptingOrders(restaurant, new Date('2026-01-04T03:29:00.000Z'))).toBe(false);
    expect(isRestaurantAcceptingOrders(restaurant, new Date('2026-01-04T03:30:00.000Z'))).toBe(true);
  });

  it('keeps overnight hours open after midnight on the following day', () => {
    const hours = [
      { weekday: 0, openTime: '18:00', closeTime: '02:00', isClosed: false },
      ...Array.from({ length: 6 }, (_value, index) => ({ weekday: index + 1, openTime: '09:00', closeTime: '17:00', isClosed: true })),
    ];
    expect(isRestaurantAcceptingOrders({ isOpen: true, hours }, new Date('2026-01-04T19:30:00.000Z'))).toBe(true);
  });

  it('respects the manual closed toggle even during listed hours', () => {
    expect(isRestaurantAcceptingOrders({ isOpen: false, hours: regularHours }, new Date('2026-01-04T04:00:00.000Z'))).toBe(false);
  });
});

databaseSuite('partner restaurant profile API', () => {
  let prisma;
  let partner;
  let otherPartner;
  let partnerCookie;
  let otherPartnerCookie;
  let restaurantId;

  const profile = {
    name: 'Step Five Test Kitchen',
    description: 'Pickup counter near the old bus stand.',
    address: '12 Main Road, Vidisha, Madhya Pradesh',
    city: 'Vidisha',
    latitude: 23.525123,
    longitude: 77.808136,
    logoUrl: 'https://example.com/step-five-logo.png',
    coverUrl: '',
    defaultPrepMinutes: 25,
    isOpen: true,
    hours: [
      { weekday: 0, openTime: '09:00', closeTime: '17:00', isClosed: false },
      ...Array.from({ length: 6 }, (_value, index) => ({ weekday: index + 1, openTime: '09:00', closeTime: '17:00', isClosed: true })),
    ],
  };

  beforeAll(async () => {
    prisma = getPrisma();
    const suffix = randomUUID();
    [partner, otherPartner] = await Promise.all([
      prisma.user.create({ data: { name: 'Step Five Owner', email: `step5-owner-${suffix}@foodview.test`, passwordHash: 'test-only', role: 'FOOD_PARTNER' } }),
      prisma.user.create({ data: { name: 'Step Five Other Owner', email: `step5-other-${suffix}@foodview.test`, passwordHash: 'test-only', role: 'FOOD_PARTNER' } }),
    ]);
    partnerCookie = `foodview_token=${createToken(partner)}`;
    otherPartnerCookie = `foodview_token=${createToken(otherPartner)}`;
  });

  afterAll(async () => {
    if (partner || otherPartner) {
      await getPrisma().user.deleteMany({ where: { id: { in: [partner?.id, otherPartner?.id].filter(Boolean) } } });
    }
    await disconnectPrisma();
  });

  it('saves a partner profile and returns the saved values after reload', async () => {
    const saved = await request(app).put('/api/restaurants/me').set('Cookie', partnerCookie).send(profile);
    expect(saved.status).toBe(200);
    restaurantId = saved.body.restaurant.id;

    const reloaded = await request(app).get('/api/restaurants/me').set('Cookie', partnerCookie);
    expect(reloaded.status).toBe(200);
    expect(reloaded.body.restaurant).toMatchObject({
      id: restaurantId,
      name: profile.name,
      description: profile.description,
      address: profile.address,
      city: profile.city,
      logoUrl: profile.logoUrl,
      defaultPrepMinutes: profile.defaultPrepMinutes,
      isOpen: true,
      acceptingOrders: expect.any(Boolean),
    });
    expect(Number(reloaded.body.restaurant.latitude)).toBeCloseTo(profile.latitude, 5);
    expect(Number(reloaded.body.restaurant.longitude)).toBeCloseTo(profile.longitude, 5);
    expect(reloaded.body.restaurant.hours).toHaveLength(7);
  });

  it('rejects latitude outside the valid coordinate range', async () => {
    const response = await request(app).put('/api/restaurants/me')
      .set('Cookie', partnerCookie)
      .send({ ...profile, latitude: 90.000001 });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('reports that a manually closed restaurant is not accepting orders', async () => {
    const response = await request(app).patch('/api/restaurants/me/open')
      .set('Cookie', partnerCookie)
      .send({ isOpen: false });
    expect(response.status).toBe(200);
    expect(response.body.restaurant.isOpen).toBe(false);
    expect(response.body.restaurant.acceptingOrders).toBe(false);
  });

  it('returns 403 when another partner tries to edit this restaurant by id', async () => {
    const response = await request(app).put(`/api/restaurants/${restaurantId}`)
      .set('Cookie', otherPartnerCookie)
      .send({ ...profile, name: 'Not Your Restaurant' });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });
});
