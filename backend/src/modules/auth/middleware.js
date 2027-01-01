import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { getPrisma } from '../../lib/prisma.js';

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.foodview_token;
    if (!token) throw new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue.');
    if (env.JWT_SECRET.length < 32) throw new AppError(503, 'AUTH_NOT_CONFIGURED', 'Authentication is not configured.');
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await getPrisma().user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue.');
    req.user = user;
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue.'));
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = req.cookies?.foodview_token;
    if (token && env.JWT_SECRET.length >= 32) {
      const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
      const user = await getPrisma().user.findUnique({ where: { id: payload.sub }, select: { id: true, role: true } });
      if (user) req.user = user;
    }
  } catch {
    req.user = null;
  }
  next();
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'UNAUTHENTICATED', 'Sign in to continue.'));
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'FORBIDDEN', 'This account cannot access that area.'));
    next();
  };
}
