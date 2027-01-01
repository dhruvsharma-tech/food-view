import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().default(''),
  JWT_SECRET: z.string().default(''),
  JWT_EXPIRES_IN: z.string().default('7d'),
  IMAGEKIT_PUBLIC_KEY: z.string().default(''),
  IMAGEKIT_PRIVATE_KEY: z.string().default(''),
  IMAGEKIT_URL_ENDPOINT: z.string().default(''),
  RAZORPAY_KEY_ID: z.string().default(''),
  RAZORPAY_KEY_SECRET: z.string().default(''),
  MOCK_PAYMENTS: z.enum(['true', 'false']).default('false'),
});

export const env = envSchema.parse(process.env);
