import { z } from 'zod';

const mediaSchema = z.object({
  type: z.enum(['IMAGE', 'VIDEO']),
  url: z.string().url().max(2048),
  thumbnail: z.string().url().max(2048).optional(),
  altText: z.string().trim().max(240).default(''),
  sortOrder: z.number().int().min(0).max(50).default(0),
});

export const createDishSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1600).default(''),
  ingredients: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  priceRupees: z.coerce.number().positive().max(100000).refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 0.000001, 'Use up to two decimal places.'),
  type: z.enum(['VEG', 'NON_VEG']),
  prepMinutes: z.coerce.number().int().min(1).max(240).default(20),
  categoryId: z.string().cuid().optional().nullable(),
  isAvailable: z.boolean().default(true),
  isPublished: z.boolean().default(false),
  media: z.array(mediaSchema).max(10).default([]),
});

export const updateDishSchema = createDishSchema.partial().refine((value) => Object.keys(value).length > 0, 'Add at least one field.');
