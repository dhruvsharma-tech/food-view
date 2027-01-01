import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { describe, expect, it } from 'vitest';

const databaseUrl = process.env.DATABASE_URL;
const databaseTests = databaseUrl && !databaseUrl.includes('replace-me') ? describe : describe.skip;

databaseTests('PostgreSQL and PostGIS foundation', () => {
  it('measures geography distance and enforces database constraints', async () => {
    const pool = new pg.Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 15_000, max: 1 });
    const client = await pool.connect();
    const suffix = randomUUID();
    const owners = [randomUUID(), randomUUID()];
    const restaurants = [randomUUID(), randomUUID()];
    const emails = owners.map((ownerId) => `step2-${ownerId}@foodview.test`);

    try {
      await client.query('BEGIN');
      for (let index = 0; index < owners.length; index += 1) {
        await client.query(
          'INSERT INTO "User" ("id", "email", "passwordHash", "name", "role", "updatedAt") VALUES ($1, $2, $3, $4, $5, now())',
          [owners[index], emails[index], 'test-hash', `Step 2 ${index}`, 'FOOD_PARTNER'],
        );
        const latitude = 0;
        const longitude = index === 0 ? 0 : 0.01;
        await client.query(
          `INSERT INTO "Restaurant" ("id", "ownerId", "name", "slug", "address", "latitude", "longitude", "location", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, ST_SetSRID(ST_MakePoint($8, $9), 4326)::geography, now())`,
          [restaurants[index], owners[index], `Step 2 ${index} ${suffix.slice(0, 8)}`, `step-2-${suffix}-${index}`, 'Test location', latitude, longitude, longitude, latitude],
        );
      }

      const distanceResult = await client.query(
        'SELECT ST_Distance(a."location", b."location") AS distance FROM "Restaurant" a CROSS JOIN "Restaurant" b WHERE a."id" = $1 AND b."id" = $2',
        restaurants,
      );
      const distanceMeters = Number(distanceResult.rows[0].distance);
      expect(Math.abs(distanceMeters - 1113.195) / 1113.195).toBeLessThan(0.01);

      await client.query('SAVEPOINT duplicate_email_check');
      let duplicateEmailRejected = false;
      try {
        await client.query(
          'INSERT INTO "User" ("id", "email", "passwordHash", "name", "updatedAt") VALUES ($1, $2, $3, $4, now())',
          [randomUUID(), emails[0], 'test-hash', 'Duplicate email'],
        );
      } catch (error) {
        duplicateEmailRejected = error.code === '23505';
      }
      await client.query('ROLLBACK TO SAVEPOINT duplicate_email_check');
      expect(duplicateEmailRejected).toBe(true);

      await client.query('SAVEPOINT negative_price_check');
      let negativePriceRejected = false;
      try {
        await client.query(
          'INSERT INTO "Dish" ("id", "restaurantId", "name", "pricePaise", "type", "updatedAt") VALUES ($1, $2, $3, $4, $5, now())',
          [randomUUID(), restaurants[0], `Step 2 dish ${suffix}`, -1, 'VEG'],
        );
      } catch (error) {
        negativePriceRejected = error.code === '23514';
      }
      await client.query('ROLLBACK TO SAVEPOINT negative_price_check');
      expect(negativePriceRejected).toBe(true);
    } finally {
      await client.query('ROLLBACK').catch(() => {});
      client.release();
      await pool.end();
    }
  }, 30_000);
});
