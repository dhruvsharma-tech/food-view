import { z } from 'zod';

const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use 24-hour HH:mm time.');
const coordinate = (min, max) => z.preprocess(
  (value) => value === '' || value === null ? undefined : value,
  z.coerce.number().finite().min(min).max(max),
);

export const restaurantProfileSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1200).default(''),
  address: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(100).default('Vidisha'),
  latitude: coordinate(-90, 90),
  longitude: coordinate(-180, 180),
  logoUrl: z.string().url().max(2048).optional().or(z.literal('')),
  defaultPrepMinutes: z.coerce.number().int().min(1).max(240).default(20),
  isOpen: z.boolean().default(false),
  hours: z.array(z.object({
    weekday: z.number().int().min(0).max(6),
    openTime: time,
    closeTime: time,
    isClosed: z.boolean().default(false),
  })).length(7).optional(),
}).superRefine((value, context) => {
  if (value.hours && new Set(value.hours.map((item) => item.weekday)).size !== 7) {
    context.addIssue({ code: 'custom', path: ['hours'], message: 'Add one hours entry for each day of the week.' });
  }
});
