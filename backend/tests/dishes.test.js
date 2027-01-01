import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { disconnectPrisma, getPrisma } from '../src/lib/prisma.js';
import { createToken } from '../src/modules/auth/service.js';

const databaseConfigured = Boolean(process.env.DATABASE_URL && env.JWT_SECRET.length >= 32);
const databaseSuite = databaseConfigured ? describe : describe.skip;

databaseSuite('partner dish management API', () => {
  let owner;
  let otherOwner;
  let ownerCookie;
  let otherOwnerCookie;
  let dishId;

  const image = { type: 'IMAGE', url: 'https://cdn.example.test/masala-dosa.webp', altText: 'Masala dosa' };
  const payload = {
    name: 'Step Six Masala Dosa',
    description: 'Crisp dosa with potato masala.',
    ingredients: ['rice', 'potato', 'spices'],
    priceRupees: 149.5,
    type: 'VEG',
    prepMinutes: 18,
    categoryId: null,
    isAvailable: true,
    isPublished: true,
    media: [image],
  };

  beforeAll(async () => {
    const prisma = getPrisma();
    const suffix = randomUUID();
    [owner, otherOwner] = await Promise.all([
      prisma.user.create({ data: { name: 'Step Six Owner', email: `step6-owner-${suffix}@foodview.test`, passwordHash: 'test-only', role: 'FOOD_PARTNER' } }),
      prisma.user.create({ data: { name: 'Step Six Other Owner', email: `step6-other-${suffix}@foodview.test`, passwordHash: 'test-only', role: 'FOOD_PARTNER' } }),
    ]);
    await Promise.all([
      prisma.restaurant.create({ data: { ownerId: owner.id, name: 'Step Six Kitchen', slug: `step-six-${suffix}-a`, address: '1 Main Road, Vidisha', latitude: 23.525, longitude: 77.808 } }),
      prisma.restaurant.create({ data: { ownerId: otherOwner.id, name: 'Step Six Other Kitchen', slug: `step-six-${suffix}-b`, address: '2 Main Road, Vidisha', latitude: 23.526, longitude: 77.809 } }),
    ]);
    ownerCookie = `foodview_token=${createToken(owner)}`;
    otherOwnerCookie = `foodview_token=${createToken(otherOwner)}`;
  });

  afterAll(async () => {
    const userIds = [owner?.id, otherOwner?.id].filter(Boolean);
    if (userIds.length) await getPrisma().user.deleteMany({ where: { id: { in: userIds } } });
    await disconnectPrisma();
  });

  it('creates a dish with an image and no video', async () => {
    const created = await request(app).post('/api/dishes').set('Cookie', ownerCookie).send(payload);
    expect(created.status).toBe(201);
    expect(created.body.dish).toMatchObject({
      name: payload.name,
      pricePaise: 14950,
      isPublished: true,
      media: [expect.objectContaining({ type: 'IMAGE', url: image.url })],
    });
    expect(created.body.dish.media.some((item) => item.type === 'VIDEO')).toBe(false);
    dishId = created.body.dish.id;
  });

  it('adds an optional video to an existing dish', async () => {
    const video = { type: 'VIDEO', url: 'https://cdn.example.test/masala-dosa.mp4', thumbnail: 'https://cdn.example.test/masala-dosa-thumb.jpg', sortOrder: 1 };
    const response = await request(app).put(`/api/dishes/${dishId}`)
      .set('Cookie', ownerCookie)
      .send({ media: [image, video] });
    expect(response.status).toBe(200);
    expect(response.body.dish.media.map((item) => item.type)).toEqual(['IMAGE', 'VIDEO']);
  });

  it('rejects zero and negative prices', async () => {
    for (const priceRupees of [0, -1]) {
      const response = await request(app).post('/api/dishes')
        .set('Cookie', ownerCookie)
        .send({ ...payload, name: `${payload.name} ${priceRupees}`, priceRupees });
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('returns a clear 400 when the upload is not a supported media type', async () => {
    const response = await request(app).post('/api/dishes/media')
      .set('Cookie', ownerCookie)
      .attach('file', Buffer.from('not a supported image or video'), { filename: 'notes.txt', contentType: 'text/plain' });
    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({ code: 'INVALID_MEDIA_TYPE', message: expect.stringContaining('JPEG') });
  });

  it('forbids another partner from editing the dish', async () => {
    const response = await request(app).put(`/api/dishes/${dishId}`)
      .set('Cookie', otherOwnerCookie)
      .send({ name: 'Not Your Dish' });
    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('archives a dish without deleting its database record or exposing it publicly', async () => {
    const archived = await request(app).delete(`/api/dishes/${dishId}`).set('Cookie', ownerCookie);
    expect(archived.status).toBe(200);
    expect(archived.body.archived).toBe(true);

    const publicList = await request(app).get('/api/dishes');
    expect(publicList.status).toBe(200);
    expect(publicList.body.dishes.some((dish) => dish.id === dishId)).toBe(false);

    const stored = await getPrisma().dish.findUnique({ where: { id: dishId }, select: { isArchived: true } });
    expect(stored).toEqual({ isArchived: true });
  });
});
