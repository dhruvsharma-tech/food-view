import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

export function checkOrigin(req, _res, next) {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (!origin) return next();

  const allowed = new Set([env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173']);
  if (!allowed.has(origin)) {
    return next(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'This request origin is not allowed.'));
  }
  return next();
}
