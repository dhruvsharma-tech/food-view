import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.ts';
import { env } from '../config/env.js';
import { AppError } from './errors.js';

let client;

export function getPrisma() {
  if (!env.DATABASE_URL) {
    throw new AppError(503, 'DATABASE_NOT_CONFIGURED', 'Set DATABASE_URL in backend/.env to use this feature.');
  }

  if (!client) {
    client = new PrismaClient({
      adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
    });
  }

  return client;
}

export async function disconnectPrisma() {
  if (client) await client.$disconnect();
  client = undefined;
}
