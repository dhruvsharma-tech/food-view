import { Router } from 'express';
import multer from 'multer';
import { asyncHandler } from '../../lib/async-handler.js';
import { AppError } from '../../lib/errors.js';
import { validate } from '../../middleware/validate.js';
import { requireAuth, requireRole } from '../auth/middleware.js';
import { archive, categories, create, list, partnerList, update, uploadMedia } from './controller.js';
import { MAX_VIDEO_SIZE_BYTES, mediaTypeForMime } from './media.js';
import { createDishSchema, updateDishSchema } from './validation.js';

const router = Router();
const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_SIZE_BYTES },
  fileFilter(_req, file, callback) {
    if (!mediaTypeForMime(file.mimetype)) {
      callback(new AppError(400, 'INVALID_MEDIA_TYPE', 'Choose a JPEG, PNG, WebP, MP4 or WebM file.'));
      return;
    }
    callback(null, true);
  },
});

router.get('/categories', asyncHandler(categories));
router.get('/partner', requireAuth, requireRole('FOOD_PARTNER'), asyncHandler(partnerList));
router.post('/media', requireAuth, requireRole('FOOD_PARTNER'), uploader.single('file'), asyncHandler(uploadMedia));
router.post('/', requireAuth, requireRole('FOOD_PARTNER'), validate(createDishSchema), asyncHandler(create));
router.put('/:id', requireAuth, requireRole('FOOD_PARTNER'), validate(updateDishSchema), asyncHandler(update));
router.delete('/:id', requireAuth, requireRole('FOOD_PARTNER'), asyncHandler(archive));
router.get('/', asyncHandler(list));

export default router;
