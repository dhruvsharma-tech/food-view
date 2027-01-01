import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../lib/async-handler.js';
import { AppError, errorResponse } from '../../lib/errors.js';
import { currentUser, login, logout, register } from './controller.js';
import { requireAuth } from './middleware.js';
import { loginSchema, registerSchema } from './validation.js';

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler(req, res) {
    const error = new AppError(429, 'RATE_LIMITED', 'Too many sign-in attempts. Try again in 15 minutes.');
    res.status(429).json(errorResponse(error, req.id));
  },
});

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(register));
router.post('/login', authLimiter, validate(loginSchema), asyncHandler(login));
router.post('/logout', asyncHandler(logout));
router.get('/me', requireAuth, asyncHandler(currentUser));

export default router;
