import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/async-handler.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { mine, updateById, updateMine, updateOpen } from './controller.js';
import { restaurantProfileSchema } from './validation.js';

const router = Router();
router.get('/me', requireAuth, requireRole('FOOD_PARTNER'), asyncHandler(mine));
router.put('/me', requireAuth, requireRole('FOOD_PARTNER'), validate(restaurantProfileSchema), asyncHandler(updateMine));
router.patch('/me/open', requireAuth, requireRole('FOOD_PARTNER'), validate(z.object({ isOpen: z.boolean() })), asyncHandler(updateOpen));
router.put('/:id', requireAuth, requireRole('FOOD_PARTNER'), validate(restaurantProfileSchema), asyncHandler(updateById));

export default router;
